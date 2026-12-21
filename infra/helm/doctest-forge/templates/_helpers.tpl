{{- define "doctest-forge.name" -}}
{{- .Chart.Name -}}
{{- end -}}

{{- define "doctest-forge.fullname" -}}
{{- printf "%s-%s" .Release.Name .Chart.Name | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "doctest-forge.labels" -}}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version }}
app.kubernetes.io/name: {{ include "doctest-forge.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}

{{- define "doctest-forge.selectorLabels" -}}
app.kubernetes.io/name: {{ include "doctest-forge.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}
