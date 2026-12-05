variable "docker_host" {
  type        = string
  description = "Docker daemon endpoint used by OpenTofu."
  default     = "npipe:////./pipe/docker_engine"
}

variable "backend_port" {
  type        = number
  description = "Loopback port exposed for the IaC backend."
  default     = 3001

  validation {
    condition     = var.backend_port >= 1024 && var.backend_port <= 65535
    error_message = "backend_port must be an unprivileged TCP port."
  }
}

variable "frontend_port" {
  type        = number
  description = "Loopback port exposed for the IaC frontend."
  default     = 7401

  validation {
    condition     = var.frontend_port >= 1024 && var.frontend_port <= 65535
    error_message = "frontend_port must be an unprivileged TCP port."
  }
}

variable "mongo_port" {
  type        = number
  description = "Loopback port exposed for the IaC MongoDB instance."
  default     = 27018

  validation {
    condition     = var.mongo_port >= 1024 && var.mongo_port <= 65535
    error_message = "mongo_port must be an unprivileged TCP port."
  }
}

variable "mongo_root_username" {
  type        = string
  description = "Local-only MongoDB root username."
  default     = "root"
}

variable "mongo_root_password" {
  type        = string
  description = "Local-only MongoDB root password."
  sensitive   = true
  default     = "restaurant-iac-local-password"
}

variable "jwt_secret" {
  type        = string
  description = "Local-only JWT signing secret."
  sensitive   = true
  default     = "restaurant-iac-local-jwt-secret"
}

variable "refresh_token_pepper" {
  type        = string
  description = "Local-only refresh-token pepper."
  sensitive   = true
  default     = "restaurant-iac-local-refresh-pepper"
}
