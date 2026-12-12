<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { buildStayIcs, downloadIcs } from './utils/stayCalendar.js'

import logoImg from '../assets/images/logo.svg'
import iconBed from '../assets/images/icon-bed.svg'
import iconHouse from '../assets/images/icon-house.svg'
import iconPin from '../assets/images/icon-pin.svg'
import iconBreakfastOutline from '../assets/images/icon-breakfast-outline.svg'
import iconMail from '../assets/images/icon-mail.svg'
import iconMenu from '../assets/images/icon-menu.svg'
import iconClose from '../assets/images/icon-close.svg'
import iconSun from '../assets/images/icon-sun.svg'
import iconSparkle from '../assets/images/icon-sparkle.svg'
import iconBarcode from '../assets/images/icon-barcode.svg'
import iconKey from '../assets/images/icon-key.svg'
import iconWifi from '../assets/images/icon-wifi.svg'
import iconBreakfast from '../assets/images/icon-breakfast.svg'

const navItems = [
  { id: 'your-stay', label: 'Your stay', icon: iconBed, badge: 1 },
  { id: 'the-house', label: 'The house', icon: iconHouse },
  { id: 'around-town', label: 'Around town', icon: iconPin },
  { id: 'breakfast', label: 'Breakfast', icon: iconBreakfastOutline },
  { id: 'messages', label: 'Messages', icon: iconMail },
]

const receiptItems = [
  { label: 'Room · La Garrigue × 4 nights', amount: '€ 620.00' },
  { label: 'Breakfast × 2 guests', amount: '€ 96.00' },
  { label: 'Tourist tax', amount: '€ 14.40' },
]

// Stay details (single source of truth for the receipt and calendar file)
const stay = {
  room: 'La Garrigue',
  checkIn: { date: '2026-04-25', time: '15:00' },
  checkOut: { date: '2026-04-29', time: '11:00' },
}

const bookingRef = {
  number: 'MS-2026',
  code: '0421-AH',
}

const wifiNetwork = 'Le Soleil · Guest'
const wifiPassword = 'soleil-2026'

const activeNav = ref('your-stay')
const isMobileMenuOpen = ref(false)
const copyStatus = ref('idle') // 'idle' | 'copied' | 'failed'
let copyTimeoutId = null

const copyLabel = computed(() => {
  if (copyStatus.value === 'copied') return 'COPIED'
  if (copyStatus.value === 'failed') return 'FAILED'
  return 'COPY'
})

const copyAnnouncement = computed(() => {
  if (copyStatus.value === 'copied') return 'Wi-Fi password copied to clipboard.'
  if (copyStatus.value === 'failed') return 'Could not copy the Wi-Fi password. Please copy it manually.'
  return ''
})

function selectNav(id) {
  activeNav.value = id
  isMobileMenuOpen.value = false
}

function openMobileMenu() {
  isMobileMenuOpen.value = true
}

function closeMobileMenu() {
  isMobileMenuOpen.value = false
}

function handleKeydown(event) {
  if (event.key === 'Escape' && isMobileMenuOpen.value) {
    closeMobileMenu()
  }
}

// Fallback for browsers/contexts without the async Clipboard API.
// execCommand returns a boolean; it does not throw when the copy is blocked.
function copyWithExecCommand(text) {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'absolute'
  textarea.style.left = '-9999px'
  document.body.appendChild(textarea)
  textarea.select()

  let succeeded = false
  try {
    succeeded = document.execCommand('copy')
  } catch {
    succeeded = false
  } finally {
    document.body.removeChild(textarea)
  }

  return succeeded
}

async function copyWifiPassword() {
  let succeeded = false

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(wifiPassword)
      succeeded = true
    } catch {
      succeeded = false
    }
  }

  if (!succeeded) {
    succeeded = copyWithExecCommand(wifiPassword)
  }

  // Only report success when the copy was actually confirmed
  copyStatus.value = succeeded ? 'copied' : 'failed'

  if (copyTimeoutId) clearTimeout(copyTimeoutId)
  copyTimeoutId = setTimeout(() => {
    copyStatus.value = 'idle'
  }, 2000)
}

function printReceipt() {
  window.print()
}

function addToCalendar() {
  const icsContent = buildStayIcs({
    uid: `${bookingRef.number}-${bookingRef.code}@maisonsoleil.example`,
    summary: `Stay at Maison Soleil — Room ${stay.room}`,
    description: `Booking № ${bookingRef.number} ${bookingRef.code}. Check-in from ${stay.checkIn.time}. Ring the brass bell by the blue door.`,
    location: `Maison Soleil, 12 Rue des Oliviers, Cassis, France`,
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
  })

  downloadIcs(icsContent, 'maison-soleil-stay.ics')
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (copyTimeoutId) clearTimeout(copyTimeoutId)
})
</script>

<template>
  <div class="app-shell">
    <!-- Mobile Top Header -->
    <header class="mobile-header">
      <a href="#your-stay" class="brand" @click.prevent="selectNav('your-stay')">
        <img :src="logoImg" alt="Maison Soleil" class="brand__logo" />
      </a>
      <button
        type="button"
        class="icon-button"
        aria-label="Open navigation menu"
        :aria-expanded="isMobileMenuOpen"
        aria-controls="mobile-nav-drawer"
        @click="openMobileMenu"
      >
        <img :src="iconMenu" alt="" aria-hidden="true" width="18" height="18" />
      </button>
    </header>

    <!-- Mobile Navigation Drawer -->
    <div
      v-if="isMobileMenuOpen"
      class="mobile-backdrop"
      aria-hidden="true"
      @click="closeMobileMenu"
    ></div>

    <aside
      id="mobile-nav-drawer"
      class="mobile-drawer"
      :class="{ 'mobile-drawer--open': isMobileMenuOpen }"
      aria-label="Mobile navigation"
    >
      <div class="mobile-drawer__header">
        <a href="#your-stay" class="brand" @click.prevent="selectNav('your-stay')">
          <img :src="logoImg" alt="Maison Soleil" class="brand__logo" />
        </a>
        <button
          type="button"
          class="icon-button"
          aria-label="Close navigation menu"
          @click="closeMobileMenu"
        >
          <img :src="iconClose" alt="" aria-hidden="true" width="18" height="18" />
        </button>
      </div>

      <nav class="nav-list" aria-label="Guest navigation">
        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          class="nav-item"
          :class="{ 'nav-item--active': activeNav === item.id }"
          :aria-current="activeNav === item.id ? 'page' : undefined"
          @click="selectNav(item.id)"
        >
          <span class="nav-item__left">
            <img :src="item.icon" alt="" aria-hidden="true" class="nav-item__icon" />
            <span>{{ item.label }}</span>
          </span>
          <span v-if="item.badge" class="nav-item__badge">{{ item.badge }}</span>
        </button>
      </nav>

      <div class="sidebar__footer">
        <section class="weather-card" aria-label="Local weather in Cassis">
          <div class="weather-card__orb" aria-hidden="true"></div>
          <p class="weather-card__eyebrow">TODAY IN CASSIS</p>
          <p class="weather-card__temp">27°</p>
          <p class="weather-card__desc">Sunny · light breeze</p>
        </section>

        <hr class="sidebar__divider" />

        <footer class="hotel-meta">
          <p>EST. 1987</p>
          <p>MAISON SOLEIL · 12 RUE DES OLIVIERS · CASSIS</p>
          <p>© 2026 MAISON SOLEIL</p>
        </footer>
      </div>
    </aside>

    <!-- Desktop Sidebar -->
    <aside class="sidebar" aria-label="Sidebar">
      <div class="sidebar__top">
        <a href="#your-stay" class="brand" @click.prevent="selectNav('your-stay')">
          <img :src="logoImg" alt="Maison Soleil" class="brand__logo" />
        </a>
      </div>

      <nav class="nav-list" aria-label="Guest navigation">
        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          class="nav-item"
          :class="{ 'nav-item--active': activeNav === item.id }"
          :aria-current="activeNav === item.id ? 'page' : undefined"
          @click="selectNav(item.id)"
        >
          <span class="nav-item__left">
            <img :src="item.icon" alt="" aria-hidden="true" class="nav-item__icon" />
            <span>{{ item.label }}</span>
          </span>
          <span v-if="item.badge" class="nav-item__badge">{{ item.badge }}</span>
        </button>
      </nav>

      <div class="sidebar__footer">
        <section class="weather-card" aria-label="Local weather in Cassis">
          <div class="weather-card__orb" aria-hidden="true"></div>
          <p class="weather-card__eyebrow">TODAY IN CASSIS</p>
          <p class="weather-card__temp">27°</p>
          <p class="weather-card__desc">Sunny · light breeze</p>
        </section>

        <hr class="sidebar__divider" />

        <footer class="hotel-meta">
          <p>EST. 1987</p>
          <p>MAISON SOLEIL · 12 RUE DES OLIVIERS · CASSIS</p>
          <p>© 2026 MAISON SOLEIL</p>
        </footer>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="main-content" id="your-stay">
      <div class="main-container">
        <!-- Page Header -->
        <header class="page-header">
          <div class="page-header__title-group">
            <p class="eyebrow">BOOKING · CONFIRMED</p>
            <h1 class="page-title">
              Bienvenue, <span class="page-title__accent">Lucia.</span>
            </h1>
          </div>

          <div class="page-header__actions">
            <button type="button" class="btn btn--secondary" @click="printReceipt">
              Print receipt
            </button>
            <button type="button" class="btn btn--primary" @click="addToCalendar">
              Add to calendar
            </button>
          </div>
        </header>

        <!-- Booking Cards Hero -->
        <section class="hero-stage" aria-label="Booking summary and welcome note">
          <div class="booking-cards">
            <!-- Receipt Card -->
            <article class="receipt-card" aria-label="Booking receipt">
              <div class="receipt-card__top">
                <div>
                  <p class="mono-label">RECEIPT</p>
                  <h2 class="receipt-card__title">Your stay</h2>
                </div>
                <div class="receipt-card__number">
                  <p>№ MS-2026</p>
                  <p>0421-AH</p>
                </div>
              </div>

              <hr class="receipt-card__rule" />

              <div class="receipt-card__dates">
                <div>
                  <p class="mono-label">CHECK IN</p>
                  <p class="receipt-card__date">25 Apr</p>
                  <p class="receipt-card__time">Saturday · 15:00</p>
                </div>
                <div>
                  <p class="mono-label">CHECK OUT</p>
                  <p class="receipt-card__date">29 Apr</p>
                  <p class="receipt-card__time">Wednesday · 11:00</p>
                </div>
              </div>

              <hr class="receipt-card__rule" />

              <dl class="receipt-card__items">
                <div
                  v-for="item in receiptItems"
                  :key="item.label"
                  class="receipt-card__item"
                >
                  <dt>{{ item.label }}</dt>
                  <dd>{{ item.amount }}</dd>
                </div>
              </dl>

              <hr class="receipt-card__rule receipt-card__rule--strong" />

              <div class="receipt-card__total">
                <span class="mono-label">TOTAL PAID</span>
                <span class="receipt-card__total-amount">€ 730.40</span>
              </div>

              <div class="receipt-card__bottom">
                <span class="mono-label">PAID · WISE · GBP</span>
                <img
                  :src="iconBarcode"
                  alt="Booking reference barcode"
                  class="receipt-card__barcode"
                />
              </div>
            </article>

            <!-- Welcome Card -->
            <article class="welcome-card" aria-label="Welcome note from your host">
              <div class="welcome-card__top">
                <span class="welcome-card__eyebrow">WELCOME CARD</span>
                <img :src="iconSun" alt="" aria-hidden="true" class="welcome-card__sun" />
              </div>

              <div class="welcome-card__body">
                <p class="welcome-card__lead">A note from your host,</p>
                <h2 class="welcome-card__host">Margaux.</h2>
                <p class="welcome-card__message">
                  We're so glad you're coming. The shutters will be open, the lemonade cold,
                  and the cat – <em>Poivre</em> – pretending not to notice you.
                </p>
              </div>

              <div class="welcome-card__footer">
                <p class="welcome-card__room-label">ROOM</p>
                <p class="welcome-card__room-name">La Garrigue</p>
              </div>
            </article>
          </div>

          <p class="fan-hint" aria-hidden="true">
            <img :src="iconSparkle" alt="" width="8" height="8" />
            <span>HOVER TO FAN</span>
            <img :src="iconSparkle" alt="" width="8" height="8" />
          </p>
        </section>

        <!-- Guest Info Row -->
        <section class="info-grid" aria-label="Essential stay details">
          <!-- 01 Arrival -->
          <article class="info-card info-card--terracotta">
            <div class="info-card__header">
              <div class="info-card__category">
                <span class="info-card__icon-badge info-card__icon-badge--terracotta">
                  <img :src="iconKey" alt="" aria-hidden="true" width="18" height="18" />
                </span>
                <span class="info-card__label info-card__label--terracotta">ARRIVAL</span>
              </div>
              <span class="info-card__number info-card__number--terracotta">01</span>
            </div>

            <h2 class="info-card__title">Check-in from 15:00</h2>
            <p class="info-card__subtitle">Sat, 25 April</p>
            <p class="info-card__text">
              Ring the brass bell by the blue door. If we're at the market, the key is in
              the terracotta pot by the olive tree.
            </p>
          </article>

          <!-- 02 Wifi -->
          <article class="info-card info-card--blue">
            <div class="info-card__header">
              <div class="info-card__category">
                <span class="info-card__icon-badge info-card__icon-badge--blue">
                  <img :src="iconWifi" alt="" aria-hidden="true" width="18" height="18" />
                </span>
                <span class="info-card__label info-card__label--blue">WIFI</span>
              </div>
              <span class="info-card__number info-card__number--blue">02</span>
            </div>

            <h2 class="info-card__title">{{ wifiNetwork }}</h2>
            <p class="info-card__subtitle">Password below</p>

            <div class="wifi-rows">
              <div class="wifi-row">
                <span class="wifi-row__key">NETWORK</span>
                <span class="wifi-row__value">{{ wifiNetwork }}</span>
              </div>
              <div class="wifi-row">
                <span class="wifi-row__key">PASSWORD</span>
                <div class="wifi-row__password-group">
                  <span class="wifi-row__value wifi-row__value--mono">{{ wifiPassword }}</span>
                  <button
                    type="button"
                    class="copy-btn"
                    :class="{
                      'copy-btn--copied': copyStatus === 'copied',
                      'copy-btn--failed': copyStatus === 'failed',
                    }"
                    @click="copyWifiPassword"
                  >
                    {{ copyLabel }}
                  </button>
                </div>
              </div>
            </div>
            <span class="sr-only" aria-live="polite">
              {{ copyAnnouncement }}
            </span>
          </article>

          <!-- 03 Breakfast -->
          <article class="info-card info-card--rose">
            <div class="info-card__header">
              <div class="info-card__category">
                <span class="info-card__icon-badge info-card__icon-badge--rose">
                  <img :src="iconBreakfast" alt="" aria-hidden="true" width="18" height="18" />
                </span>
                <span class="info-card__label info-card__label--rose">BREAKFAST</span>
              </div>
              <span class="info-card__number info-card__number--rose">03</span>
            </div>

            <h2 class="info-card__title">Served 8 – 10:30</h2>
            <p class="info-card__subtitle">On the terrace</p>
            <p class="info-card__text">
              Fresh figs, Marseille honey, pain au levain, and espresso. Gluten-free option?
              Leave a note the night before.
            </p>
          </article>
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
/* ==========================================================================
   App Shell & Sidebar
   ========================================================================== */

.app-shell {
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  min-height: 100vh;
  background-color: var(--color-neutral-50);
}

.sidebar {
  display: flex;
  flex-direction: column;
  padding: 1.5rem 1.25rem;
  border-right: 1px solid var(--color-neutral-200);
  background-color: var(--color-neutral-50);
  position: sticky;
  top: 0;
  height: 100vh;
}

.sidebar__top {
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--color-neutral-200);
  margin-bottom: 1rem;
}

.brand {
  display: inline-flex;
  align-items: center;
}

.brand__logo {
  height: 40px;
  width: auto;
}

.nav-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.nav-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0.7rem 0.875rem;
  border-radius: var(--radius-md);
  color: var(--color-neutral-700);
  font-size: var(--text-base);
  font-weight: 500;
  transition: background-color var(--transition-base), color var(--transition-base),
    box-shadow var(--transition-base);
}

.nav-item:hover {
  background-color: var(--color-neutral-100);
  color: var(--color-neutral-900);
}

.nav-item--active {
  background-color: var(--color-neutral-0);
  color: var(--color-neutral-900);
  box-shadow: var(--shadow-sm);
}

.nav-item__left {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
}

.nav-item__icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.nav-item__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: var(--color-terracotta-600);
  color: var(--color-neutral-0);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 500;
}

.sidebar__footer {
  margin-top: auto;
  padding-top: 1.5rem;
}

/* Weather Card */
.weather-card {
  position: relative;
  overflow: hidden;
  padding: 1.125rem 1.25rem;
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, var(--color-sun-300) 0%, var(--color-sun-200) 100%);
  color: var(--color-neutral-900);
  box-shadow: 0 8px 20px hsla(42, 83%, 58%, 0.22);
}

.weather-card__orb {
  position: absolute;
  top: -22px;
  right: -20px;
  width: 82px;
  height: 82px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, var(--color-sun-200) 0%, var(--color-sun-500) 75%);
  box-shadow: -4px 6px 14px hsla(33, 60%, 35%, 0.14);
}

.weather-card__eyebrow {
  position: relative;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.08em;
  color: var(--color-neutral-700);
  margin-bottom: 0.25rem;
}

.weather-card__temp {
  position: relative;
  font-family: var(--font-serif);
  font-size: 2.125rem;
  line-height: 1.1;
  color: var(--color-neutral-900);
  margin-bottom: 0.35rem;
}

.weather-card__desc {
  position: relative;
  font-size: var(--text-sm);
  color: var(--color-neutral-800);
}

.sidebar__divider {
  border: none;
  border-top: 1px dashed var(--color-neutral-400);
  margin: 1.25rem 0 1rem;
}

.hotel-meta {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  font-family: var(--font-mono);
  font-size: 0.65rem;
  line-height: 1.5;
  letter-spacing: 0.06em;
  color: var(--color-neutral-600);
}

/* ==========================================================================
   Mobile Header & Drawer
   ========================================================================== */

.mobile-header {
  display: none;
}

.mobile-backdrop {
  display: none;
}

.mobile-drawer {
  display: none;
}

.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-neutral-400);
  background-color: var(--color-neutral-0);
  transition: background-color var(--transition-base), border-color var(--transition-base);
}

.icon-button:hover {
  background-color: var(--color-neutral-100);
}

/* ==========================================================================
   Main Content & Header
   ========================================================================== */

.main-content {
  padding: 2.25rem 3rem 3rem;
  min-width: 0;
}

.main-container {
  max-width: 1080px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  margin-bottom: 2.5rem;
}

.eyebrow {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: 0.14em;
  color: var(--color-neutral-600);
  margin-bottom: 0.45rem;
}

.page-title {
  font-family: var(--font-serif);
  font-size: clamp(2rem, 3.2vw, 2.75rem);
  font-weight: 400;
  line-height: 1.1;
  color: var(--color-neutral-900);
}

.page-title__accent {
  font-style: italic;
  color: var(--color-terracotta-600);
}

.page-header__actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.65rem 1.25rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-sm);
  font-weight: 600;
  white-space: nowrap;
  transition: transform var(--transition-base), background-color var(--transition-base),
    border-color var(--transition-base), box-shadow var(--transition-base);
}

.btn:active {
  transform: translateY(1px);
}

.btn--secondary {
  background-color: var(--color-neutral-0);
  color: var(--color-neutral-900);
  border: 1px solid var(--color-neutral-400);
}

.btn--secondary:hover {
  background-color: var(--color-neutral-100);
  border-color: var(--color-neutral-600);
}

.btn--primary {
  background-color: var(--color-neutral-900);
  color: var(--color-neutral-0);
  border: 1px solid var(--color-neutral-900);
}

.btn--primary:hover {
  background-color: var(--color-neutral-800);
  box-shadow: 0 6px 16px hsla(33, 15%, 15%, 0.18);
}

/* ==========================================================================
   Hero Booking Cards (Fanned Pair)
   ========================================================================== */

.hero-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 2.75rem;
}

.booking-cards {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem 0 1.5rem;
}

.receipt-card,
.welcome-card {
  width: 390px;
  border-radius: var(--radius-xl);
  transition: transform var(--transition-fan), box-shadow var(--transition-fan);
}

/* Receipt Card */
.receipt-card {
  position: relative;
  z-index: 1;
  background-color: var(--color-neutral-0);
  padding: 1.75rem 1.875rem;
  box-shadow: var(--shadow-hero);
  transform: rotate(-2.5deg) translateX(12px);
}

.receipt-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.mono-label {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.1em;
  color: var(--color-neutral-600);
}

.receipt-card__title {
  font-family: var(--font-serif);
  font-size: 1.375rem;
  font-weight: 400;
  color: var(--color-neutral-900);
  margin-top: 0.15rem;
}

.receipt-card__number {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  text-align: right;
  color: var(--color-neutral-600);
}

.receipt-card__rule {
  border: none;
  border-top: 1px solid var(--color-neutral-200);
  margin: 1.1rem 0;
}

.receipt-card__rule--strong {
  border-top-color: var(--color-neutral-400);
}

.receipt-card__dates {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.receipt-card__date {
  font-family: var(--font-serif);
  font-size: 1.75rem;
  line-height: 1.2;
  color: var(--color-neutral-900);
  margin: 0.25rem 0 0.15rem;
}

.receipt-card__time {
  font-size: 0.75rem;
  color: var(--color-neutral-600);
}

.receipt-card__items {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.receipt-card__item {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: var(--text-sm);
  color: var(--color-neutral-800);
}

.receipt-card__item dd {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  white-space: nowrap;
}

.receipt-card__total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.receipt-card__total-amount {
  font-family: var(--font-serif);
  font-size: 1.625rem;
  color: var(--color-neutral-900);
}

.receipt-card__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.receipt-card__barcode {
  height: 24px;
  width: auto;
}

/* Welcome Card */
.welcome-card {
  position: relative;
  z-index: 2;
  min-height: 416px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 1.75rem 1.875rem;
  background: linear-gradient(
    155deg,
    var(--color-terracotta-400) 0%,
    var(--color-terracotta-600) 48%,
    var(--color-terracotta-700) 100%
  );
  color: var(--color-neutral-0);
  box-shadow: var(--shadow-terracotta);
  transform: rotate(2.5deg) translateX(-12px);
}

.welcome-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.welcome-card__eyebrow {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.12em;
  color: hsla(41, 100%, 93%, 0.85);
}

.welcome-card__sun {
  width: 38px;
  height: 38px;
}

.welcome-card__body {
  margin: 1.5rem 0 auto;
}

.welcome-card__lead {
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 1.125rem;
  color: var(--color-sun-200);
  margin-bottom: 0.25rem;
}

.welcome-card__host {
  font-family: var(--font-serif);
  font-style: italic;
  font-weight: 400;
  font-size: 2.35rem;
  line-height: 1.1;
  color: var(--color-neutral-0);
  margin-bottom: 1.25rem;
}

.welcome-card__message {
  font-size: var(--text-base);
  line-height: 1.65;
  color: hsla(41, 100%, 96%, 0.92);
}

.welcome-card__footer {
  padding-top: 1.5rem;
}

.welcome-card__room-label {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.12em;
  color: hsla(41, 100%, 93%, 0.78);
  margin-bottom: 0.15rem;
}

.welcome-card__room-name {
  font-family: var(--font-serif);
  font-size: 1.25rem;
  color: var(--color-neutral-0);
}

/* Hover to fan interaction on pointer devices */
@media (hover: hover) and (min-width: 961px) {
  .booking-cards:hover .receipt-card {
    transform: rotate(-5.5deg) translateX(-18px) translateY(-4px);
  }

  .booking-cards:hover .welcome-card {
    transform: rotate(5.5deg) translateX(18px) translateY(-4px);
  }
}

.fan-hint {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.12em;
  color: var(--color-neutral-600);
  margin-top: 0.25rem;
}

/* ==========================================================================
   Guest Info Grid
   ========================================================================== */

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.25rem;
}

.info-card {
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
  border-radius: var(--radius-lg);
  background-color: var(--color-neutral-0);
  border: 1px solid var(--color-neutral-200);
  box-shadow: var(--shadow-card);
  transition: transform var(--transition-base), box-shadow var(--transition-base),
    border-color var(--transition-base);
}

@media (hover: hover) {
  .info-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 18px 36px hsla(33, 22%, 20%, 0.11), 0 4px 12px hsla(33, 22%, 20%, 0.06);
  }

  .info-card--terracotta:hover {
    border-color: hsla(15, 74%, 41%, 0.35);
  }

  .info-card--blue:hover {
    border-color: hsla(230, 49%, 56%, 0.35);
  }

  .info-card--rose:hover {
    border-color: hsla(340, 48%, 52%, 0.35);
  }

  .info-card:hover .info-card__icon-badge {
    transform: scale(1.08);
  }
}

@media (prefers-reduced-motion: reduce) {
  .info-card,
  .info-card__icon-badge {
    transition: none;
  }

  .info-card:hover,
  .info-card:hover .info-card__icon-badge {
    transform: none;
  }
}

.info-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
}

.info-card__category {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
}

.info-card__icon-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  transition: transform var(--transition-base);
}

.info-card__icon-badge--terracotta {
  background-color: var(--color-terracotta-600);
}

.info-card__icon-badge--blue {
  background-color: var(--color-blue-500);
}

.info-card__icon-badge--rose {
  background-color: var(--color-rose-500);
}

.info-card__label {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 500;
  letter-spacing: 0.12em;
}

.info-card__label--terracotta,
.info-card__number--terracotta {
  color: var(--color-terracotta-600);
}

.info-card__label--blue,
.info-card__number--blue {
  color: var(--color-blue-500);
}

.info-card__label--rose,
.info-card__number--rose {
  color: var(--color-rose-500);
}

.info-card__number {
  font-family: var(--font-serif);
  font-size: 1.25rem;
}

.info-card__title {
  font-family: var(--font-serif);
  font-size: 1.35rem;
  font-weight: 400;
  line-height: 1.2;
  color: var(--color-neutral-900);
  margin-bottom: 0.25rem;
}

.info-card__subtitle {
  font-size: var(--text-sm);
  color: var(--color-neutral-600);
  margin-bottom: 1rem;
}

.info-card__text {
  font-size: var(--text-body);
  line-height: 1.6;
  color: var(--color-neutral-700);
}

/* Wi-Fi Details */
.wifi-rows {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: auto;
}

.wifi-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.55rem 0.75rem;
  border-radius: var(--radius-sm);
  background-color: var(--color-neutral-100);
}

.wifi-row__key {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  letter-spacing: 0.08em;
  color: var(--color-neutral-600);
}

.wifi-row__value {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--color-neutral-900);
}

.wifi-row__value--mono {
  font-family: var(--font-mono);
  font-weight: 500;
}

.wifi-row__password-group {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.copy-btn {
  padding: 0.22rem 0.5rem;
  border-radius: 6px;
  border: 1px solid var(--color-neutral-400);
  background-color: var(--color-neutral-0);
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  color: var(--color-neutral-700);
  transition: background-color var(--transition-base), color var(--transition-base),
    border-color var(--transition-base);
}

.copy-btn:hover {
  background-color: var(--color-neutral-900);
  border-color: var(--color-neutral-900);
  color: var(--color-neutral-0);
}

.copy-btn--failed {
  background-color: var(--color-terracotta-600);
  border-color: var(--color-terracotta-600);
  color: var(--color-neutral-0);
}

.copy-btn--copied {
  background-color: var(--color-blue-500);
  border-color: var(--color-blue-500);
  color: var(--color-neutral-0);
}

/* ==========================================================================
   Responsive Breakpoints
   ========================================================================== */

@media (max-width: 1180px) {
  .main-content {
    padding: 2rem 2rem 2.5rem;
  }

  .receipt-card,
  .welcome-card {
    width: 350px;
  }

  .info-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .app-shell {
    grid-template-columns: 1fr;
  }

  .sidebar {
    display: none;
  }

  .mobile-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 1.25rem;
    border-bottom: 1px solid var(--color-neutral-200);
    background-color: var(--color-neutral-50);
    position: sticky;
    top: 0;
    z-index: 20;
  }

  .mobile-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background-color: hsla(33, 15%, 15%, 0.35);
    z-index: 30;
  }

  .mobile-drawer {
    display: flex;
    flex-direction: column;
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: min(320px, 100vw);
    padding: 1.25rem;
    background-color: var(--color-neutral-50);
    box-shadow: 0 16px 40px hsla(33, 15%, 15%, 0.18);
    transform: translateX(-100%);
    transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
    z-index: 40;
    overflow-y: auto;
  }

  .mobile-drawer--open {
    transform: translateX(0);
  }

  .mobile-drawer__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 1rem;
    margin-bottom: 1rem;
    border-bottom: 1px solid var(--color-neutral-200);
  }

  .main-content {
    padding: 1.5rem 1.25rem 2.5rem;
  }

  .page-header {
    flex-direction: column;
    align-items: stretch;
    gap: 1.25rem;
    margin-bottom: 1.75rem;
  }

  .page-header__actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .booking-cards {
    flex-direction: column-reverse;
    gap: 1.25rem;
    width: 100%;
    padding: 0.5rem 0 0;
  }

  .receipt-card,
  .welcome-card {
    width: 100%;
    max-width: 420px;
  }

  .welcome-card {
    min-height: 360px;
    transform: rotate(1.5deg);
  }

  .receipt-card {
    transform: rotate(-1.5deg);
  }

  .fan-hint {
    display: none;
  }

  .info-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 360px) {
  .main-content {
    padding: 1.25rem 0.875rem 2rem;
  }

  .receipt-card,
  .welcome-card {
    padding: 1.35rem 1.25rem;
  }

  .page-header__actions {
    grid-template-columns: 1fr;
  }

  .wifi-row {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
