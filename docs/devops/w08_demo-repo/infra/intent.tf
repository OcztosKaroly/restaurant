# Pure metadata: changing owner updates this object in place, not the API.
resource "terraform_data" "intent" {
  input = {
    owner       = var.owner
    environment = "staging"
  }
}
