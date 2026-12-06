<script setup lang="ts">
import type { FetchError, ValidationIssue } from '@robots-txt-optimizer/core'
import { getRobotsTemplates } from '@robots-txt-optimizer/core/templates'
import type { RecentRobotsSnapshot } from '../../composables/useRobotsSnapshots'

const emit = defineEmits<{
  analyzeUrl: [url: string]
  openRecent: [snapshot: RecentRobotsSnapshot]
}>()

const props = defineProps<{
  loading?: boolean
  fetchError?: FetchError | null
  loadedUrl?: string | null
  validationIssues?: ValidationIssue[]
  recent?: RecentRobotsSnapshot[]
}>()

const url = defineModel<string>('url', { default: '' })
const pastedText = defineModel<string>('text', { default: '' })

const textPlaceholder = 'User-agent: *\nDisallow: /private/'

const route = useRoute()
const copyWithToast = useCopyWithToast()

const canExport = computed(() => pastedText.value.trim().length > 0)
const canAnalyze = computed(() => url.value.trim().length > 0)

function copyShareLink() {
  if (!import.meta.client) {
    return
  }
  return copyWithToast(window.location.href, 'Analysis link copied')
}

function downloadRobotsTxt() {
  if (!import.meta.client || !canExport.value) {
    return
  }
  const blob = new Blob([pastedText.value.endsWith('\n') ? pastedText.value : `${pastedText.value}\n`], {
    type: 'text/plain;charset=utf-8'
  })
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = 'robots.txt'
  link.click()
  URL.revokeObjectURL(objectUrl)
}

const hasShareableQuery = computed(() =>
  Boolean(route.query.url || route.query.r)
)

function submitUrl() {
  if (url.value.trim()) {
    emit('analyzeUrl', url.value.trim())
  }
}

type RobotsTemplate = ReturnType<typeof getRobotsTemplates>[number]

const pendingTemplate = ref<RobotsTemplate | null>(null)
const confirmOpen = computed({
  get: () => pendingTemplate.value !== null,
  set: (open) => {
    if (!open) {
      pendingTemplate.value = null
    }
  }
})

function applyTemplate(template: RobotsTemplate) {
  pastedText.value = template.text
  pendingTemplate.value = null
}

const templateItems = computed(() => [
  getRobotsTemplates().map(template => ({
    label: template.name,
    description: template.description,
    onSelect: () => {
      if (pastedText.value.trim()) {
        pendingTemplate.value = template
      } else {
        applyTemplate(template)
      }
    }
  }))
])
</script>

<template>
  <div class="rounded-lg overflow-hidden bg-default ring ring-default divide-y divide-default">
    <div class="space-y-4 p-4 sm:p-6">
      <UFormField
        label="Website URL"
        hint="We'll fetch /robots.txt from this site"
      >
        <div class="flex flex-col gap-2 sm:flex-row">
          <UInput
            v-model="url"
            placeholder="example.com"
            class="flex-1"
            autocomplete="url"
            inputmode="url"
            aria-label="Website URL to fetch robots.txt from"
            :disabled="props.loading"
            @keyup.enter="submitUrl"
          />
          <UButton
            :loading="props.loading"
            :disabled="!canAnalyze"
            icon="i-lucide-search"
            class="sm:shrink-0"
            @click="submitUrl"
          >
            Analyze
          </UButton>
        </div>
      </UFormField>

      <div
        v-if="props.recent?.length"
        class="flex flex-wrap items-center gap-2"
      >
        <span class="text-xs text-muted">
          Recent
        </span>
        <UButton
          v-for="snapshot in props.recent"
          :key="snapshot.key"
          size="xs"
          variant="soft"
          color="neutral"
          :disabled="props.loading"
          :aria-label="`Re-analyze ${snapshot.label}`"
          @click="emit('openRecent', snapshot)"
        >
          {{ snapshot.label }}
        </UButton>
      </div>

      <p
        v-if="props.loadedUrl"
        class="text-sm text-muted"
      >
        Loaded
        <a
          :href="props.loadedUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary hover:underline"
        >{{ props.loadedUrl }}</a>
      </p>

      <UAlert
        v-if="props.fetchError"
        color="error"
        variant="subtle"
        icon="i-lucide-alert-circle"
        :title="props.fetchError.message"
      >
        <template #description>
          <p>
            Open
            <a
              :href="props.fetchError.url"
              target="_blank"
              rel="noopener noreferrer"
              class="text-current underline"
            >{{ props.fetchError.url }}</a>
            in your browser, copy the robots.txt content, then paste it below to analyze.
          </p>
        </template>
      </UAlert>

      <UFormField label="robots.txt content">
        <template #hint>
          <div class="flex flex-wrap items-center justify-end gap-2">
            <UButton
              v-if="hasShareableQuery"
              variant="link"
              size="xs"
              icon="i-lucide-link"
              class="p-0"
              @click="copyShareLink"
            >
              Copy link
            </UButton>
            <UButton
              v-if="canExport"
              variant="link"
              size="xs"
              icon="i-lucide-download"
              class="p-0"
              @click="downloadRobotsTxt"
            >
              Download
            </UButton>
            <UDropdownMenu
              :items="templateItems"
              :content="{ align: 'end' }"
              :ui="{ content: 'w-80', itemDescription: 'whitespace-normal' }"
            >
              <UButton
                variant="link"
                size="xs"
                icon="i-lucide-layout-template"
                trailing-icon="i-lucide-chevron-down"
                class="p-0"
              >
                Start from a template
              </UButton>
            </UDropdownMenu>
          </div>
        </template>
        <RobotsLineNumberTextarea
          v-model="pastedText"
          :rows="12"
          :validation-issues="props.validationIssues ?? []"
          :placeholder="textPlaceholder"
        />
      </UFormField>
    </div>

    <UModal
      v-model:open="confirmOpen"
      title="Replace current content?"
      :description="`This replaces the current content with the ${pendingTemplate?.name ?? ''} template.`"
    >
      <template #footer="{ close }">
        <UButton
          variant="outline"
          color="neutral"
          @click="close"
        >
          Cancel
        </UButton>
        <UButton
          @click="pendingTemplate && applyTemplate(pendingTemplate)"
        >
          Replace
        </UButton>
      </template>
    </UModal>
  </div>
</template>
