<script setup lang="ts">
import { PROJECT_CATEGORIES } from '#shared/content'
import { toAbsoluteSiteUrl } from '#shared/utils/site'

const { content } = usePortfolioContent()
const { canonicalUrl, homeUrl, siteUrl } = useSiteSeo()

usePageSeo(
  computed(() => ({
    title: content.value.pages.projects.title,
    description: content.value.pages.projects.description,
  })),
)

useBreadcrumbJsonLd(
  computed(() => [
    { name: content.value.navigation.home, item: homeUrl.value },
    { name: content.value.pages.projects.heading, item: canonicalUrl.value },
  ]),
)

useJsonLd(
  'projects',
  computed(() => ({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: content.value.pages.projects.title,
    itemListElement: content.value.projects.map((project, index) => {
      const link = project.links.site ?? project.links.code
      return {
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'CreativeWork',
          name: project.title,
          description: project.description,
          ...(link ? { url: toAbsoluteSiteUrl(link, siteUrl.value) } : {}),
          author: { '@id': `${siteUrl.value}/#person` },
        },
      }
    }),
  })),
)

// The filter runs in the light script of Wissem UI (data-wi-filter).
const filters = computed(() => [
  { value: 'all' as const, label: content.value.projectFilters.all },
  ...PROJECT_CATEGORIES.filter((category) =>
    content.value.projects.some((project) => project.category === category),
  ).map((category) => ({
    value: category,
    label: content.value.projectCategories[category],
  })),
])
</script>

<template>
  <UContainer>
    <PageHeader
      :eyebrow="content.pages.projects.eyebrow"
      :title="content.pages.projects.heading"
      :description="content.pages.projects.description"
    />

    <WAmbient as="section" :intensity="0.16" class="space-y-8 border-t border-default py-10 sm:py-14">
      <div
        role="group"
        data-wi-filter="project-list"
        :aria-label="content.projectFilters.label"
        class="wi-glass wi-glass--pill inline-flex max-w-full gap-1 overflow-x-auto p-1 [scrollbar-width:none]"
      >
        <UButton
          v-for="item in filters"
          :key="item.value"
          :label="item.label"
          :aria-pressed="item.value === 'all'"
          :color="item.value === 'all' ? 'primary' : 'neutral'"
          :variant="item.value === 'all' ? 'soft' : 'ghost'"
          size="sm"
          class="min-h-11 shrink-0 rounded-full px-3.5 sm:min-h-0 sm:px-4"
          :data-value="item.value"
        />
      </div>

      <div id="project-list" class="relative isolate space-y-6">
        <GlassShapes layout="list" />
        <ProjectCard
          v-for="(project, index) in content.projects"
          :key="project.id"
          :data-wi-item="project.category"
          :project="project"
          :actions="content.projectActions"
          :eager="index === 0"
          heading-level="h2"
        />
      </div>
    </WAmbient>
  </UContainer>
</template>
