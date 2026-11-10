variable "lab_id" {
  type = string
  validation {
    condition     = can(regex("^[a-f0-9]{8}$", var.lab_id))
    error_message = "Use the eight-character ID prepared by lab.py."
  }
}
variable "docker_host" {
  type = string
  validation {
    condition     = startswith(var.docker_host, "unix://")
    error_message = "This teaching lab supports a local Unix-socket Docker daemon."
  }
}
variable "api_image_id" {
  type = string
}
variable "gateway_image_id" {
  type = string
}
variable "host_port" {
  type = number
  validation {
    condition     = var.host_port >= 1024 && var.host_port <= 65535
    error_message = "Choose an unprivileged TCP port."
  }
}
variable "message" {
  type    = string
  default = "IaC v1"
}
variable "owner" {
  type    = string
  default = "hallgato"
}
variable "upstream_port" {
  type    = number
  default = 8080
}

locals {
  prefix = "devops09-${var.lab_id}"
}
