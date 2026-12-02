locals {
  prefix         = "restaurant-iac"
  mongo_uri      = "mongodb://${var.mongo_root_username}:${var.mongo_root_password}@${local.prefix}-mongo:27017/restaurant?authSource=admin"
  backend_image  = "${local.prefix}-backend:local"
  frontend_image = "${local.prefix}-frontend:local"
}

resource "docker_network" "app" {
  name   = "${local.prefix}-network"
  driver = "bridge"

  labels {
    label = "restaurant.managed-by"
    value = "opentofu"
  }
}

resource "docker_volume" "mongo_data" {
  name = "${local.prefix}-mongo-data"

  labels {
    label = "restaurant.managed-by"
    value = "opentofu"
  }
}

resource "docker_volume" "uploads" {
  name = "${local.prefix}-uploads"

  labels {
    label = "restaurant.managed-by"
    value = "opentofu"
  }
}

resource "docker_image" "backend" {
  name = local.backend_image

  build {
    context    = "${path.module}/../../server"
    dockerfile = "Dockerfile.production"
  }
}

resource "docker_image" "frontend" {
  name = local.frontend_image

  build {
    context    = "${path.module}/../../client"
    dockerfile = "Dockerfile"
  }
}

resource "docker_container" "mongo" {
  name  = "${local.prefix}-mongo"
  image = "mongo:8.0.17"

  env = [
    "MONGO_INITDB_ROOT_USERNAME=${var.mongo_root_username}",
    "MONGO_INITDB_ROOT_PASSWORD=${var.mongo_root_password}",
    "MONGO_INITDB_DATABASE=restaurant",
  ]

  restart      = "unless-stopped"
  wait         = true
  wait_timeout = 90

  ports {
    ip       = "127.0.0.1"
    external = var.mongo_port
    internal = 27017
    protocol = "tcp"
  }

  mounts {
    type   = "volume"
    source = docker_volume.mongo_data.name
    target = "/data/db"
  }

  networks_advanced {
    name = docker_network.app.name
  }

  healthcheck {
    test     = ["CMD-SHELL", "mongosh --quiet --username \"$${MONGO_INITDB_ROOT_USERNAME}\" --password \"$${MONGO_INITDB_ROOT_PASSWORD}\" --authenticationDatabase admin --eval \"db.adminCommand('ping').ok\" | grep 1 >/dev/null"]
    interval = "10s"
    timeout  = "5s"
    retries  = 12
  }

  labels {
    label = "restaurant.managed-by"
    value = "opentofu"
  }
}

resource "docker_container" "backend" {
  name  = "${local.prefix}-backend"
  image = docker_image.backend.image_id

  env = [
    "TZ=Europe/Budapest",
    "PORT=3000",
    "NODE_ENV=development",
    "MONGO_URI=${local.mongo_uri}",
    "CLIENT_ORIGIN=http://localhost:${var.frontend_port}",
    "TRUST_PROXY=false",
    "JWT_SECRET=${var.jwt_secret}",
    "REFRESH_TOKEN_PEPPER=${var.refresh_token_pepper}",
    "REFRESH_COOKIE_NAME=restaurant_rt",
  ]

  restart      = "unless-stopped"
  wait         = true
  wait_timeout = 90

  ports {
    ip       = "127.0.0.1"
    external = var.backend_port
    internal = 3000
    protocol = "tcp"
  }

  mounts {
    type   = "volume"
    source = docker_volume.uploads.name
    target = "/usr/src/app/uploads"
  }

  networks_advanced {
    name    = docker_network.app.name
    aliases = ["restaurant-backend"]
  }

  healthcheck {
    test     = ["CMD", "node", "-e", "fetch('http://localhost:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
    interval = "15s"
    timeout  = "5s"
    retries  = 10
  }

  depends_on = [docker_container.mongo]

  labels {
    label = "restaurant.managed-by"
    value = "opentofu"
  }
}

resource "docker_container" "frontend" {
  name  = "${local.prefix}-frontend"
  image = docker_image.frontend.image_id

  restart      = "unless-stopped"
  wait         = true
  wait_timeout = 60

  ports {
    ip       = "127.0.0.1"
    external = var.frontend_port
    internal = 80
    protocol = "tcp"
  }

  healthcheck {
    test     = ["CMD", "wget", "-q", "-O", "/dev/null", "http://localhost/"]
    interval = "10s"
    timeout  = "5s"
    retries  = 6
  }

  networks_advanced {
    name = docker_network.app.name
  }

  depends_on = [docker_container.backend]

  labels {
    label = "restaurant.managed-by"
    value = "opentofu"
  }
}
