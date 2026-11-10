output "url" {
  value = "http://127.0.0.1:${var.host_port}"
}
output "api_id" {
  value = docker_container.service.id
}
output "gateway_id" {
  value = docker_container.gateway.id
}
output "volume_name" {
  value = docker_volume.data.name
}
output "intent" {
  value = terraform_data.intent.output
}
