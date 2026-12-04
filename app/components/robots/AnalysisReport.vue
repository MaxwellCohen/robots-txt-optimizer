<script setup lang="ts">
import {
  formatAnalysisReport,
  type RobotsAnalysis
} from '@robots-txt-optimizer/core'
import type { FetchDiagnostic } from '@robots-txt-optimizer/core/fetch'

const props = defineProps<{
  analysis: RobotsAnalysis
  source?: string | null
  diagnostics?: FetchDiagnostic[]
}>()

const report = computed(() => formatAnalysisReport(props.analysis, {
  source: props.source ?? undefined,
  diagnostics: props.diagnostics
}))

const copyWithToast = useCopyWithToast()

function copyReport() {
  return copyWithToast(report.value, 'Analysis report copied')
}

function downloadReport() {
  if (!import.meta.client) {
    return
  }
  const blob = new Blob([report.value], { type: 'text/markdown;charset=utf-8' })
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = 'robots-txt-analysis.md'
  link.click()
  URL.revokeObjectURL(objectUrl)
}
</script>

<template>
  <RobotsCollapsibleCard
    icon="i-lucide-file-text"
    title="Analysis report"
    description="Shareable Markdown for stakeholders, PRs, and audits"
    :default-open="false"
  >
    <template #actions>
      <UButton
        icon="i-lucide-copy"
        variant="outline"
        size="sm"
        @click="copyReport"
      >
        Copy
      </UButton>
      <UButton
        icon="i-lucide-download"
        size="sm"
        @click="downloadReport"
      >
        Download .md
      </UButton>
    </template>

    <div class="max-h-96 overflow-auto content-visibility-auto">
      <RobotsLineNumberPre :text="report" />
    </div>
  </RobotsCollapsibleCard>
</template>
