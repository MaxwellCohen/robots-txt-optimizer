<script setup lang="ts">
import {
  compareRobotsTxt,
  formatComparisonReport,
  type RobotsComparison
} from '@robots-txt-optimizer/core'
import { useDebounceFn } from '@vueuse/core'

useSeoMeta({
  title: 'Compare robots.txt files',
  description: 'Compare two robots.txt files — staging vs production or before vs after — and see exactly which crawl verdicts changed.',
  ogTitle: 'Compare robots.txt files — Robots.txt Optimizer',
  ogDescription: 'See which paths and crawlers gain or lose access between two robots.txt files.'
})

const route = useRoute()
const router = useRouter()
const copyWithToast = useCopyWithToast()

function createSide(queryKey: 'a' | 'b') {
  const fetcher = useRobotsFetch()
  const initial = route.query[queryKey]
  return reactive({
    queryKey,
    url: typeof initial === 'string' ? initial : '',
    text: '',
    fetcher
  })
}

const sides = [createSide('a'), createSide('b')] as const
const labels = { a: 'Before', b: 'After' } as const

const hasShareableQuery = computed(() =>
  Boolean(route.query.a || route.query.b)
)

function copyShareLink() {
  if (!import.meta.client) {
    return
  }
  return copyWithToast(window.location.href, 'Comparison link copied')
}

function downloadSide(side: typeof sides[number]) {
  if (!import.meta.client || !side.text.trim()) {
    return
  }
  const blob = new Blob([side.text.endsWith('\n') ? side.text : `${side.text}\n`], {
    type: 'text/plain;charset=utf-8'
  })
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = `robots-${side.queryKey}.txt`
  link.click()
  URL.revokeObjectURL(objectUrl)
}

async function load(side: typeof sides[number], updateQuery = true) {
  const url = side.url.trim()
  if (!url) {
    return
  }
  if (updateQuery) {
    await router.replace({ query: { ...route.query, [side.queryKey]: url } })
  }
  const result = await side.fetcher.fetchRobotsTxt(url)
  if (result) {
    side.text = result.text
  }
}

const comparison = ref<RobotsComparison | null>(null)

const recompare = useDebounceFn(() => {
  const [before, after] = sides
  comparison.value = before.text.trim() || after.text.trim()
    ? compareRobotsTxt(before.text, after.text)
    : null
}, 300)

watch(() => [sides[0].text, sides[1].text], recompare)

const comparisonReport = computed(() => {
  if (!comparison.value) {
    return ''
  }
  const [before, after] = sides
  return formatComparisonReport(comparison.value, {
    beforeSource: before.url.trim() || undefined,
    afterSource: after.url.trim() || undefined
  })
})

function copyComparisonReport() {
  if (!comparisonReport.value) {
    return
  }
  return copyWithToast(comparisonReport.value, 'Comparison report copied')
}

function downloadComparisonReport() {
  if (!import.meta.client || !comparisonReport.value) {
    return
  }
  const blob = new Blob([comparisonReport.value], { type: 'text/markdown;charset=utf-8' })
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = 'robots-txt-comparison.md'
  link.click()
  URL.revokeObjectURL(objectUrl)
}

onMounted(() => {
  for (const side of sides) {
    if (side.url) {
      load(side, false)
    }
  }
})
</script>

<template>
  <div class="max-w-5xl mx-auto px-4 py-8 space-y-8">
    <div class="space-y-2 text-center">
      <h1 class="text-3xl font-bold tracking-tight">
        Compare robots.txt files
      </h1>
      <p class="text-muted max-w-2xl mx-auto">
        Load staging and production, or an old and new version, to see which crawlers and paths gain or lose access.
      </p>
      <div
        v-if="hasShareableQuery"
        class="flex justify-center"
      >
        <UButton
          variant="link"
          size="sm"
          icon="i-lucide-link"
          @click="copyShareLink"
        >
          Copy link
        </UButton>
      </div>
    </div>

    <div class="grid gap-4 md:grid-cols-2">
      <div
        v-for="side in sides"
        :key="side.queryKey"
        class="space-y-4 rounded-lg bg-default p-4 ring ring-default"
      >
        <div class="flex items-center justify-between gap-2">
          <h2 class="font-semibold">
            {{ labels[side.queryKey] }}
          </h2>
          <UButton
            v-if="side.text.trim()"
            variant="link"
            size="xs"
            icon="i-lucide-download"
            class="p-0"
            @click="downloadSide(side)"
          >
            Download
          </UButton>
        </div>
        <div class="flex flex-col gap-2 sm:flex-row">
          <UInput
            v-model="side.url"
            placeholder="example.com"
            class="flex-1"
            autocomplete="url"
            inputmode="url"
            :aria-label="`${labels[side.queryKey]} website URL`"
            :disabled="side.fetcher.loading"
            @keyup.enter="load(side)"
          />
          <UButton
            :loading="side.fetcher.loading"
            :disabled="!side.url.trim()"
            icon="i-lucide-cloud-download"
            variant="outline"
            class="sm:shrink-0"
            @click="load(side)"
          >
            Fetch
          </UButton>
        </div>
        <div
          v-if="side.fetcher.error"
          role="alert"
        >
          <UAlert
            color="error"
            variant="subtle"
            icon="i-lucide-alert-circle"
            :title="side.fetcher.error.message"
          />
        </div>
        <RobotsLineNumberTextarea
          v-model="side.text"
          :aria-label="`${labels[side.queryKey]} robots.txt content`"
          :rows="12"
          :validation-issues="[]"
          placeholder="Paste robots.txt content"
        />
      </div>
    </div>

    <UCard
      v-if="comparison"
      :ui="{ root: 'overflow-hidden' }"
    >
      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <UIcon
              name="i-lucide-git-compare"
              class="size-5"
              aria-hidden="true"
            />
            <h2 class="font-semibold">
              Differences
            </h2>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <UButton
              icon="i-lucide-copy"
              variant="outline"
              size="sm"
              @click="copyComparisonReport"
            >
              Copy report
            </UButton>
            <UButton
              icon="i-lucide-download"
              size="sm"
              @click="downloadComparisonReport"
            >
              Download .md
            </UButton>
          </div>
        </div>
      </template>
      <RobotsComparisonDetails :comparison="comparison" />
    </UCard>
    <UEmpty
      v-else
      icon="i-lucide-files"
      title="Add two robots.txt files"
      description="Fetch staging and production, or paste before and after content, to see what changed."
    />
  </div>
</template>
