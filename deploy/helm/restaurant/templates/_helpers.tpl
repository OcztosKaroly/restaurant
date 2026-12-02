{{- define "restaurant.name" -}}
{{- .Chart.Name -}}
{{- end -}}

{{- define "restaurant.labels" -}}
app.kubernetes.io/name: {{ include "restaurant.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
app.kubernetes.io/version: {{ default .Chart.AppVersion .Values.applicationVersion | quote }}
{{- end -}}

{{- define "restaurant.selectorLabels" -}}
app.kubernetes.io/name: {{ include "restaurant.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{- define "restaurant.imagePullSecrets" -}}
{{- if .Values.imagePullSecrets.enabled }}
imagePullSecrets:
  - name: {{ .Values.imagePullSecrets.name }}
{{- end }}
{{- end -}}

{{- define "restaurant.image" -}}
{{- if .digest -}}
{{ .repository }}@{{ .digest }}
{{- else -}}
{{ .repository }}:{{ .tag }}
{{- end -}}
{{- end -}}
