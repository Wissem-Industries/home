<script setup lang="ts">
import type { LocaleCode } from '#shared/content'
import { SITE_ROUTES } from '#shared/utils/site'

const { content, locale } = usePortfolioContent()
const { setLocale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const { sitePath } = useSiteHost()

const items = computed(() =>
  SITE_ROUTES.filter((route) => route.nav).map((route) => ({
    label: content.value.navigation[route.key],
    icon: route.icon,
    to: sitePath(route.path),
    // The English home is `/en`, a prefix of every other English page.
    exact: route.path === '/',
  })),
)

const locales = computed(() =>
  [
    { code: 'fr', icon: 'i-circle-flags-fr', label: 'Français' },
    { code: 'en', icon: 'i-circle-flags-gb', label: 'English' },
  ].map((option) => ({ ...option, to: switchLocalePath(option.code as LocaleCode) })),
)

// Only on the Wissem UI host, served with Vue; elsewhere the menu follows its links.
// setLocale also stores the language cookie: a plain link back to `/` would be
// redirected to the language chosen before.
function select(code: string) {
  setLocale(code as LocaleCode)
}
</script>

<template>
  <WNavbar :items="items" :label="content.navigation.label">
    <template #trailing>
      <WLocaleSelect
        :locales="locales"
        :current="locale"
        :label="content.localeSwitchLabel"
        @select="select"
      />
      <WColorModeButton :label="content.theme.toggle" />
    </template>
  </WNavbar>
</template>
