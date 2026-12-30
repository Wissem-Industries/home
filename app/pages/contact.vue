<script setup lang="ts">
import { CONTACT_HONEYPOT_FIELD, CONTACT_LIMITS } from '#shared/utils/contact'

const { content, locale } = usePortfolioContent()
const { canonicalUrl, homeUrl } = useSiteSeo()
const localePath = useLocalePath()
// Read by light/contact.ts, in the language of the page.
const texts = computed(() => {
  const { validation, messages } = content.value.contact
  return JSON.stringify({ validation, messages })
})
// Where a form sent without its script comes back (server/api/contact.post.ts).
const sent = 'sent' in useRoute().query
// Fields read as cut into the glass: a thin ring over a translucent fill. Their 1px violet ring
// replaces the global focus outline, which would double it.
const fieldUi = {
  base: 'rounded-lg bg-default/40 py-2 focus-visible:outline-none! focus-visible:ring-1 focus-visible:ring-primary',
}

usePageSeo(
  computed(() => ({
    title: content.value.pages.contact.title,
    description: content.value.pages.contact.description,
  })),
)

useBreadcrumbJsonLd(
  computed(() => [
    { name: content.value.navigation.home, item: homeUrl.value },
    { name: content.value.pages.contact.heading, item: canonicalUrl.value },
  ]),
)
</script>

<template>
  <UContainer>
    <PageHeader
      :eyebrow="content.pages.contact.eyebrow"
      :title="content.contact.title"
      :description="content.contact.description"
    />

    <WAmbient as="section" :intensity="0.16" class="grid items-stretch gap-5 border-t border-default py-12 lg:grid-cols-[22rem_minmax(0,1fr)] lg:py-16">
      <div v-reveal="0" class="relative isolate h-full">
        <GlassShapes />
        <WGlassCard class="h-full">
          <div class="space-y-6">
            <div class="space-y-2">
              <h2 class="text-lg font-medium text-highlighted">{{ content.contact.sidebarTitle }}</h2>
              <p class="text-sm leading-6 text-muted">{{ content.contact.sidebarDescription }}</p>
            </div>
            <ContactDetails
              :location-label="content.profile.locationLabel"
              :location="content.profile.location"
              :links="content.links"
            />
          </div>
        </WGlassCard>
      </div>

      <WGlassCard v-reveal="1" class="h-full">
        <form method="post" :action="`/api/contact?lang=${locale}`" class="space-y-6" :data-contact="texts">
          <div class="grid gap-5 sm:grid-cols-2">
            <UFormField
              name="name"
              :label="content.contact.fields.name.label"
              required
            >
              <UInput
                required
                variant="outline"
                :ui="fieldUi"
                :placeholder="content.contact.fields.name.placeholder"
                autocomplete="name"
                :minlength="CONTACT_LIMITS.name.min"
                :maxlength="CONTACT_LIMITS.name.max"
                class="w-full"
              />
            </UFormField>
            <UFormField
              name="email"
              :label="content.contact.fields.email.label"
              required
            >
              <UInput
                required
                variant="outline"
                :ui="fieldUi"
                type="email"
                :placeholder="content.contact.fields.email.placeholder"
                autocomplete="email"
                :maxlength="CONTACT_LIMITS.email.max"
                class="w-full"
              />
            </UFormField>
          </div>

          <UFormField
            name="subject"
            :label="content.contact.fields.subject.label"
            required
          >
            <UInput
              required
              variant="outline"
              :ui="fieldUi"
              :minlength="CONTACT_LIMITS.subject.min"
              :maxlength="CONTACT_LIMITS.subject.max"
              :placeholder="content.contact.fields.subject.placeholder"
              class="w-full"
            />
          </UFormField>

          <UFormField
            name="message"
            :label="content.contact.fields.message.label"
            required
          >
            <UTextarea
              required
              variant="outline"
              :ui="fieldUi"
              :minlength="CONTACT_LIMITS.message.min"
              :maxlength="CONTACT_LIMITS.message.max"
              :placeholder="content.contact.fields.message.placeholder"
              :rows="9"
              class="w-full"
            />
          </UFormField>

          <!-- Honeypot: invisible to people, filled in by bots. -->
          <div class="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
            <label>
              {{ content.contact.honeypotLabel }}
              <input
                type="text"
                :name="CONTACT_HONEYPOT_FIELD"
                tabindex="-1"
                autocomplete="off"
              >
            </label>
          </div>

          <div class="flex flex-col gap-4 border-t border-default pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex max-w-md items-start gap-2 text-xs leading-5 text-muted">
              <UIcon name="i-ri-information-line" class="mt-0.5 size-4 shrink-0" />
              <p>
                {{ content.contact.responseHint }}
                {{ content.contact.privacyNotice }}
                <NuxtLink
                  :to="localePath('/privacy')"
                  class="text-highlighted underline underline-offset-4"
                >
                  {{ content.contact.privacyLink }}
                </NuxtLink>
              </p>
            </div>
            <UButton
              type="submit"
              :label="content.contact.submit"
              trailing-icon="i-ri-send-plane-line"
              size="lg"
              class="min-h-11 justify-center sm:min-h-0 sm:min-w-52"
            />
          </div>

          <noscript>
            <p class="text-sm leading-6 text-muted">{{ content.contact.noScriptHint }}</p>
          </noscript>

          <!-- Filled by light/contact.ts, beside the button. -->
          <p
            role="status"
            data-outcome
            class="text-sm font-medium text-success empty:sr-only"
          >{{ sent ? `${content.contact.messages.successTitle}. ${content.contact.messages.successDescription}` : '' }}</p>
        </form>
      </WGlassCard>
    </WAmbient>
  </UContainer>
</template>
