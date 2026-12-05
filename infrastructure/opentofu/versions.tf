terraform {
  required_version = "= 1.13.11"

  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "= 4.6.0"
    }
  }

  backend "local" {
    path = "../.local/terraform.tfstate"
  }
}

provider "docker" {
  host = var.docker_host
}
