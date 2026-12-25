<script setup lang="ts">
import { hostedCopy } from '#shared/content/hosting'

const { content, locale } = usePortfolioContent()
const { hosting } = useRuntimeConfig().public
const { canonicalUrl, homeUrl } = useSiteSeo()

usePageSeo(
  computed(() => ({
    title: content.value.pages.legal.title,
    description: content.value.pages.legal.description,
  })),
)

useBreadcrumbJsonLd(
  computed(() => [
    { name: content.value.navigation.home, item: homeUrl.value },
    { name: content.value.pages.legal.heading, item: canonicalUrl.value },
  ]),
)
</script>

<template>
  <LegalDocument :page="content.pages.legal" :copy="hostedCopy(content.legal, 'legal', locale, hosting)" />
</template>
