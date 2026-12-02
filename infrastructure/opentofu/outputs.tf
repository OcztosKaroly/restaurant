output "backend_url" {
  value = "http://127.0.0.1:${var.backend_port}"
}

output "frontend_url" {
  value = "http://127.0.0.1:${var.frontend_port}"
}

output "mongo_url" {
  value     = "mongodb://127.0.0.1:${var.mongo_port}/restaurant"
  sensitive = true
}

output "managed_containers" {
  value = [
    docker_container.mongo.name,
    docker_container.backend.name,
    docker_container.frontend.name,
  ]
}
