resource "docker_network" "edge" {
  name   = "${local.prefix}-edge"
  driver = "bridge"

  labels {
    label = "devops.lab_id"
    value = var.lab_id
  }
}

resource "docker_network" "app" {
  name     = "${local.prefix}-net"
  driver   = "bridge"
  internal = true

  labels {
    label = "devops.lab_id"
    value = var.lab_id
  }
}

resource "docker_volume" "data" {
  name = "${local.prefix}-data"

  labels {
    label = "devops.lab_id"
    value = var.lab_id
  }
}

resource "docker_container" "service" {
  name         = "${local.prefix}-api"
  image        = var.api_image_id
  command      = ["python", "-u", "/app/server.py"]
  env          = ["APP_MESSAGE=${var.message}", "APP_ENV=staging"]
  network_mode = "bridge"
  restart      = "unless-stopped"
  memory       = 128
  memory_swap  = 256
  wait         = true
  wait_timeout = 45

  upload {
    file    = "/app/server.py"
    content = file("${path.module}/../app/server.py")
  }

  mounts {
    type   = "volume"
    source = docker_volume.data.name
    target = "/data"
  }

  networks_advanced {
    name    = docker_network.app.name
    aliases = ["api"]
  }

  healthcheck {
    test     = ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=2)"]
    interval = "2s"
    timeout  = "3s"
    retries  = 10
  }

  labels {
    label = "devops.lab_id"
    value = var.lab_id
  }
}

resource "docker_container" "gateway" {
  name         = "${local.prefix}-gateway"
  image        = var.gateway_image_id
  network_mode = "bridge"
  restart      = "unless-stopped"
  memory       = 64
  memory_swap  = 128
  wait         = true
  wait_timeout = 45
  depends_on   = [docker_container.service]

  upload {
    file    = "/etc/nginx/conf.d/default.conf"
    content = templatefile("${path.module}/../templates/default.conf.tftpl", { upstream_port = var.upstream_port })
  }

  ports {
    ip       = "127.0.0.1"
    external = var.host_port
    internal = 8080
    protocol = "tcp"
  }

  networks_advanced {
    name = docker_network.app.name
  }

  networks_advanced {
    name = docker_network.edge.name
  }

  healthcheck {
    test     = ["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/ready"]
    interval = "2s"
    timeout  = "3s"
    retries  = 10
  }

  labels {
    label = "devops.lab_id"
    value = var.lab_id
  }
}
