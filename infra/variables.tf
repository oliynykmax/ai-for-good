variable "openclaw_instances" {
  type = map(object({
    name           = string
    description    = string
    founder_email  = string
    location       = optional(string, "FIN-01")
    kind           = optional(string, "cpu")
    instance_type  = optional(string, "CPU.4V.16G")
    os             = optional(string, "ubuntu-24.04")
    os_volume_size = optional(number, 80)
    ssh_key_ids    = list(string)
    openclaw_port  = optional(number, 18789)
  }))
  description = "OpenClaw VM instances keyed by routing name. Add one entry per founder-scoped VM."
}

variable "openclaw_gateway_token" {
  type        = string
  description = "Bearer token expected by the app proxy when calling OpenClaw."
  sensitive   = true
}

variable "deepseek_api_key" {
  type        = string
  description = "DeepSeek API key for the OpenClaw provider."
  sensitive   = true
}

variable "embeddings_base_url" {
  type        = string
  description = "OpenAI-compatible /v1/ base URL for OpenClaw memory embeddings (e.g. https://api.openai.com/v1/)."
  default     = "https://api.openai.com/v1/"
}

variable "embeddings_model" {
  type        = string
  description = "Embedding model id used by OpenClaw memory search."
  default     = "text-embedding-3-small"
}

variable "embeddings_api_key" {
  type        = string
  description = "API key for the OpenAI-compatible embeddings endpoint used by OpenClaw memory."
  sensitive   = true
}
