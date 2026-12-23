'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Plug,
  PlusCircle,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { LocationInput } from '@/components/LocationInput';
import { todayIST } from '@/lib/utils';

type WidgetTab = 'book' | 'pool' | 'offer';

export default function LandingPage() {
  const router = useRouter();
  const [tab, setTab] = useState<WidgetTab>('pool');
  const [pickup, setPickup] = useState('Koramangala, Bengaluru');
  const [destination, setDestination] = useState('Kempegowda International Airport (BLR)');
  const [date, setDate] = useState(todayIST());
  const [time, setTime] = useState('17:00');
  const [passengers, setPassengers] = useState(1);

  const handleSwap = () => {
    setPickup(destination);
    setDestination(pickup);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams({
      pickup,
      destination,
      date,
      time,
      passengers: String(passengers),
    }).toString();

    if (tab === 'book') router.push(`/book?${qs}`);
    else if (tab === 'offer') router.push(`/offer?${qs}`);
    else router.push(`/pool?${qs}`);
  };

  return (
    <div className="min-h-screen">
      {/* Hero section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-brand-orange-tint/30 to-surface-page dark:from-brand-dark-bg dark:via-brand-navy-soft/50 dark:to-brand-dark-bg border-b border-surface-border dark:border-brand-dark-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left copy + Booking widget */}
            <div className="lg:col-span-7 space-y-7">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-orange-tint dark:bg-brand-orange/15 border border-brand-orange/25 text-xs font-semibold text-brand-orange-deep dark:text-brand-orange-light">
                <span className="w-2 h-2 rounded-full bg-brand-orange" />
                Private Rides · Community Pooling · Claude MCP
              </div>

              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-heading font-extrabold text-brand-navy dark:text-white leading-[1.08] tracking-tight">
                  Going somewhere?
                  <span className="block text-brand-orange mt-1">
                    Find a better way to get there.
                  </span>
                </h1>
                <p className="text-base sm:text-lg text-ink-secondary dark:text-ink-dark-muted max-w-xl leading-relaxed">
                  Book a private ride or share the journey with someone going your way. Tell Claude
                  where you&apos;re going — WeGoVroom handles the live inventory, editing, and booking.
                </p>
              </div>

              {/* Main 3-tab Booking Widget */}
              <div className="card-surface p-5 sm:p-6 shadow-elevated max-w-2xl">
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-surface-page dark:bg-brand-dark-elevated mb-5">
                  {[
                    { id: 'book' as WidgetTab, label: 'Book a Ride', icon: Car },
                    { id: 'pool' as WidgetTab, label: 'Find a Pool', icon: Compass },
                    { id: 'offer' as WidgetTab, label: 'Offer a Ride', icon: PlusCircle },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTab(item.id)}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                          active
                            ? 'bg-white dark:bg-brand-dark-card text-brand-orange shadow-soft'
                            : 'text-ink-secondary dark:text-ink-dark-muted hover:text-brand-navy dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <LocationInput
                      label="Pickup location"
                      placeholder="e.g. Koramangala, Bengaluru"
                      value={pickup}
                      onChange={setPickup}
                      dotColor="orange"
                      showCurrentLocation
                      required
                    />
                    <LocationInput
                      label="Destination"
                      placeholder="e.g. Kempegowda International Airport"
                      value={destination}
                      onChange={setDestination}
                      dotColor="navy"
                      required
                    />
                    <button
                      type="button"
                      onClick={handleSwap}
                      title="Swap locations"
                      aria-label="Swap pickup and destination"
                      className="hidden sm:flex items-center justify-center w-8 h-8 rounded-full border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card text-ink-secondary hover:text-brand-orange hover:border-brand-orange shadow-soft absolute left-1/2 -translate-x-1/2 top-[34px] z-10 transition-colors"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1.5">
                        Date (IST)
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-ink-secondary absolute left-3 top-3.5 pointer-events-none" />
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="input-field pl-9"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1.5">
                        Time
                      </label>
                      <div className="relative">
                        <Clock className="w-4 h-4 text-ink-secondary absolute left-3 top-3.5 pointer-events-none" />
                        <input
                          type="time"
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          className="input-field pl-9"
                        />
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1.5">
                        {tab === 'offer' ? 'Empty seats' : 'Passengers'}
                      </label>
                      <div className="relative">
                        <Users className="w-4 h-4 text-ink-secondary absolute left-3 top-3.5 pointer-events-none" />
                        <select
                          value={passengers}
                          onChange={(e) => setPassengers(Number(e.target.value))}
                          className="input-field pl-9"
                        >
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? 'seat' : 'seats'}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <button type="submit" className="btn-primary w-full h-12 text-sm sm:text-base">
                    {tab === 'book'
                      ? 'Estimate Private Fare'
                      : tab === 'offer'
                      ? 'Continue to Offer Ride'
                      : 'Search Shared Rides'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>

            {/* Right visual route showcase */}
            <div className="lg:col-span-5 hidden lg:block">
              <div className="relative rounded-3xl bg-brand-navy dark:bg-brand-dark-card border border-brand-navy-soft dark:border-brand-dark-border p-7 text-white shadow-elevated overflow-hidden">
                <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-brand-orange/20 blur-3xl pointer-events-none" />
                <div className="relative space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-brand-orange-light">
                      Popular Corridor · Pan-India
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold">
                      Bengaluru &amp; Across India
                    </span>
                  </div>

                  {/* Stylized route path SVG */}
                  <div className="rounded-2xl bg-brand-navy-soft/80 dark:bg-brand-dark-elevated p-5 border border-white/10 space-y-4">
                    <div className="flex items-start gap-3">
                      <span className="w-3 h-3 rounded-full bg-brand-orange mt-1 ring-4 ring-brand-orange/25 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold">Koramangala, Bengaluru</p>
                        <p className="text-xs text-slate-400">Also Indiranagar, Whitefield &amp; Electronic City</p>
                      </div>
                    </div>
                    <div className="ml-1.5 h-10 border-l-2 border-dashed border-brand-orange/60 pl-5 flex items-center">
                      <span className="text-xs text-slate-300">
                        ~40 km via Bellary Rd · Shared seats or Private ride
                      </span>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-3 h-3 rounded-sm bg-emerald-400 mt-1 ring-4 ring-emerald-400/20 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold">Kempegowda International Airport (BLR)</p>
                        <p className="text-xs text-slate-400">Also Mumbai, Delhi NCR, Hyderabad, Chennai &amp; more</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
                      <p className="text-slate-400 mb-1">Private Ride</p>
                      <p className="text-base font-heading font-bold text-white">Bike → SUV</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Deterministic fare breakdown</p>
                    </div>
                    <div className="rounded-xl bg-brand-orange/15 border border-brand-orange/30 p-3.5">
                      <p className="text-brand-orange-light mb-1">Shared Pool</p>
                      <p className="text-base font-heading font-bold text-white">Split costs</p>
                      <p className="text-[11px] text-slate-300 mt-0.5">Real-time seat inventory</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-300 pt-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Zero AI inside this app. Powered by Firebase &amp; Claude MCP.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Claude MCP Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="rounded-3xl bg-brand-navy dark:bg-brand-dark-card border border-brand-navy-soft dark:border-brand-dark-border p-8 sm:p-12 text-white relative overflow-hidden">
          <div className="absolute right-0 bottom-0 w-72 h-72 rounded-full bg-brand-orange/15 blur-3xl pointer-events-none" />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-orange/20 border border-brand-orange/30 text-xs font-semibold text-brand-orange-light">
                <Plug className="w-3.5 h-3.5" />
                Remote Model Context Protocol (MCP)
              </div>
              <h2 className="text-3xl sm:text-4xl font-heading font-extrabold leading-tight">
                Your next ride starts with a conversation.
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-lg">
                Connect your existing Claude account to find journeys, create ride listings and
                manage travel requests through WeGoVroom. All reasoning happens in Claude — all
                inventory lives in Firebase.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link href="/connect-claude" className="btn-primary">
                  Connect Claude
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/pool"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border border-white/20 text-white hover:bg-white/10 transition-colors"
                >
                  Browse Live Rides
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  step: '01',
                  title: 'Ask Claude',
                  desc: 'Describe your trip in plain language using your own Claude subscription.',
                },
                {
                  step: '02',
                  title: 'Review in WeGoVroom',
                  desc: 'Claude saves a real Firebase draft. Open it, edit time, fare, or seats.',
                },
                {
                  step: '03',
                  title: 'Publish or confirm',
                  desc: 'Your edited ride goes live so other travellers can reserve seats immediately.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-2.5"
                >
                  <span className="text-xs font-heading font-extrabold text-brand-orange">
                    STEP {item.step}
                  </span>
                  <h3 className="text-base font-heading font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <h2 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
            How WeGoVroom Works
          </h2>
          <p className="text-sm sm:text-base text-ink-secondary dark:text-ink-dark-muted">
            One unified marketplace for private ride requests and community seat sharing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: MapPin,
              title: 'Choose where you want to go',
              desc: 'Pick your pickup and destination anywhere across India — from Bengaluru to Mumbai, Delhi, Hyderabad, Chennai, Pune & more.',
            },
            {
              icon: Compass,
              title: 'Find a private or shared ride',
              desc: 'Compare transparent private vehicle estimates (Bike to SUV) with affordable shared-ride seats.',
            },
            {
              icon: CheckCircle2,
              title: 'Confirm and travel',
              desc: 'Reserve seats with atomic Firestore inventory updates or submit a private ride request.',
            },
          ].map((step, idx) => {
            const Icon = step.icon;
            return (
              <div key={idx} className="card-surface p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-brand-orange-tint dark:bg-brand-orange/15 text-brand-orange flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-ink-secondary dark:text-ink-dark-muted leading-relaxed">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
