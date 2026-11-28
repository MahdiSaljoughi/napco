"use client";

import React, { useState, useEffect } from "react";
import { MainHeader } from "@/components/main/main-header";
import {
  Activity,
  Cpu,
  Gauge,
  MapPin,
  Radio,
  ShieldCheck,
  Truck,
  Car,
  Bike,
  ArrowLeft,
  Layers,
  Wifi,
  BarChart3,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";

const LIVE_DETECTIONS = [
  {
    id: "NAP-04",
    type: "خودرو سواری",
    speed: 94,
    lane: "خط ۱",
    icon: Car,
    overLimit: false,
  },
  {
    id: "NAP-04",
    type: "کامیون و کشنده",
    speed: 78,
    lane: "خط ۲",
    icon: Truck,
    overLimit: false,
  },
  {
    id: "NAP-04",
    type: "وانت / نیمه‌سنگین",
    speed: 86,
    lane: "خط ۱",
    icon: Truck,
    overLimit: false,
  },
  {
    id: "NAP-04",
    type: "موتورسیکلت",
    speed: 112,
    lane: "خط ۱",
    icon: Bike,
    overLimit: true,
  },
];

export default function Home() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [totalCount, setTotalCount] = useState(14892);
  const [pulseTrigger, setPulseTrigger] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % LIVE_DETECTIONS.length);
      setTotalCount((prev) => prev + 1);
      setPulseTrigger(true);
      setTimeout(() => setPulseTrigger(false), 700);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const currentVehicle = LIVE_DETECTIONS[activeIndex];
  const VehicleIcon = currentVehicle.icon;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground"
    >
      <MainHeader />

      <main className="overflow-hidden">
        <section className="relative pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-border">
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:36px_36px] opacity-50 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,#000_55%,transparent_100%)]" />
          <div className="absolute -top-24 right-1/4 w-[480px] h-[260px] bg-primary/20 blur-[130px] rounded-full -z-10" />
          <div className="absolute top-20 left-1/4 w-[360px] h-[220px] bg-[var(--chart-2)]/10 blur-[120px] rounded-full -z-10" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6 text-right">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs sm:text-sm font-medium shadow-xs">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
                  </span>
                  سامانه هوشمند پایش تردد و تله‌متری جاده‌ای NAPCO
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.2]">
                  هوشمندی در قلب{" "}
                  <span className="bg-gradient-to-l from-primary via-[var(--chart-2)] to-primary bg-clip-text text-transparent">
                    آسفالت جاده‌ها
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
                  ترددشمارهای نسل جدید{" "}
                  <strong className="text-foreground font-semibold">
                    NAPCO
                  </strong>{" "}
                  با نصب مستقیم درون سطح آسفالت و ترکیب سنسورهای مغناطیسی با
                  ماژول موقعیت‌یاب دقیق، سرعت لحظه‌ای، کلاس وسیله نقلیه و حجم
                  ترافیک را با دقت صنعتی به مرکز کنترل ارسال می‌کنند.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href="/account"
                    className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm sm:text-base shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/25 transition-all"
                  >
                    ورود به پنل مانیتورینگ
                    <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                  </Link>
                  <a
                    href="#architecture"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-card hover:bg-accent border border-border hover:border-primary/40 text-card-foreground font-semibold text-sm sm:text-base transition-all"
                  >
                    مشخصات فنی سنسور
                  </a>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-border">
                  <div className="p-3 rounded-xl bg-card/50 border border-border/60">
                    <div className="text-2xl sm:text-3xl font-extrabold text-primary">
                      ۹۹.۴٪
                    </div>
                    <div className="text-xs sm:text-sm text-muted-foreground mt-1">
                      دقت تفکیک کلاس خودرو
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-card/50 border border-border/60">
                    <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
                      IP68
                    </div>
                    <div className="text-xs sm:text-sm text-muted-foreground mt-1">
                      مقاوم در برابر فشار و رطوبت
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-card/50 border border-border/60">
                    <div className="text-2xl sm:text-3xl font-extrabold text-foreground">
                      &lt; ۵۰ms
                    </div>
                    <div className="text-xs sm:text-sm text-muted-foreground mt-1">
                      تاخیر ارسال داده به سرور
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative rounded-2xl bg-card text-card-foreground p-6 shadow-xl border border-border overflow-hidden">
                  <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-l from-primary via-[var(--chart-2)] to-primary" />

                  <div className="flex items-center justify-between pb-4 mb-5 border-b border-border">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                      <span className="text-xs font-mono text-muted-foreground">
                        NODE: NAPCO-TR-04 (اتوبان همت)
                      </span>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20 font-medium">
                      آنلاین • GPS متصل
                    </span>
                  </div>

                  <div className="relative h-40 rounded-xl bg-muted/80 border border-border overflow-hidden mb-5 flex flex-col justify-between p-4">
                    <div className="flex justify-between text-[11px] font-mono text-muted-foreground z-10">
                      <span>35.7542° N, 51.3781° E</span>
                      <span className="text-primary font-semibold">
                        {pulseTrigger
                          ? "SIGNAL DETECTED!"
                          : "MAG-SENSOR: ACTIVE"}
                      </span>
                    </div>

                    <div className="w-full border-t-2 border-dashed border-primary/40 my-auto relative">
                      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
                        <span
                          className={`absolute rounded-full bg-primary/30 transition-all duration-500 ${
                            pulseTrigger
                              ? "w-16 h-16 opacity-90"
                              : "w-10 h-10 animate-ping opacity-50"
                          }`}
                        />
                        <div
                          className={`w-4 h-4 rounded-full border-2 border-background shadow-md transition-transform duration-300 ${
                            pulseTrigger
                              ? "scale-125 bg-[var(--chart-2)]"
                              : "bg-primary"
                          }`}
                        />
                      </div>

                      <div
                        key={activeIndex}
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 left-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card/95 border border-primary/40 shadow-sm text-primary animate-in fade-in slide-in-from-right-8 duration-700"
                      >
                        <VehicleIcon className="w-4 h-4" />
                        <span className="text-[10px] font-mono font-bold">
                          {currentVehicle.speed} km/h
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted-foreground z-10">
                      <span>عمق نصب: ۶ سانتی‌متر در آسفالت</span>
                      <span className="text-primary font-semibold font-mono">
                        تردد امروز: {totalCount.toLocaleString("fa-IR")}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-secondary/80 border border-border p-4 transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-muted-foreground">
                        آخرین تردد شناسایی‌شده توسط سنسور:
                      </span>
                      {currentVehicle.overLimit && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-destructive/15 text-destructive font-semibold">
                          تجاوز از سرعت مجاز
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2.5 rounded-lg transition-colors ${
                            currentVehicle.overLimit
                              ? "bg-destructive/15 text-destructive"
                              : "bg-primary/15 text-primary"
                          }`}
                        >
                          <VehicleIcon className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="font-bold text-foreground text-sm sm:text-base">
                            {currentVehicle.type}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            مسیر: {currentVehicle.lane}
                          </div>
                        </div>
                      </div>

                      <div className="text-left">
                        <div
                          className={`text-xl sm:text-2xl font-black font-mono transition-colors ${
                            currentVehicle.overLimit
                              ? "text-destructive"
                              : "text-primary"
                          }`}
                        >
                          {currentVehicle.speed}{" "}
                          <span className="text-xs font-normal text-muted-foreground font-sans">
                            km/h
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          ثبت موفق در پایگاه داده
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-foreground">
              قابلیت‌های کلیدی سخت‌افزار و سامانه NAPCO
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base">
              طراحی‌شده برای شرایط سخت جاده‌ای با کمترین نیاز به نگهداری و
              بیشترین دقت در تحلیل داده‌های ترافیکی
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: "سنجش دقیق سرعت لحظه‌ای",
                desc: "محاسبه سرعت عبور هر وسیله نقلیه با الگوریتم‌های پردازش سیگنال مغناطیسی و همگام‌سازی زمانی دقیق بدون خطای ناشی از شرایط جوی.",
                icon: Gauge,
              },
              {
                title: "تفکیک هوشمند کلاس خودرو",
                desc: "تشخیص خودکار نوع وسیله نقلیه (موتورسیکلت، سواری، وانت، اتوبوس و کامیون‌های سنگین) بر اساس الگوی طول و امضای مغناطیسی شاسی.",
                icon: Truck,
              },
              {
                title: "ماژول GPS و نقشه زنده",
                desc: "ثبت موقعیت جغرافیایی دقیق هر نود روی نقشه GIS، همگام‌سازی ساعت اتمی با ماهواره و مدیریت متمرکز ده‌ها محور مواصلاتی.",
                icon: MapPin,
              },
              {
                title: "نصب توکار در آسفالت",
                desc: "بدون نیاز به دکل‌های پرهزینه کنار جاده؛ نصب سریع درون حفره‌ای کوچک در آسفالت با مقاومت بالا در برابر عبور تریلی و برف‌روبی.",
                icon: Layers,
              },
              {
                title: "تحلیل تراکم و سرفاصله زمانی",
                desc: "محاسبه نرخ اشغال خط (Occupancy)، سرفاصله ایمن خودروها (Headway) و تشخیص خودکار گره‌های ترافیکی در لحظه.",
                icon: BarChart3,
              },
              {
                title: "ارسال امن و پایدار داده",
                desc: "پشتیبانی از پروتکل‌های صنعتی IoT و ذخیره‌سازی موقت روی حافظه داخلی سنسور در صورت قطع موقت شبکه مخابراتی.",
                icon: Wifi,
              },
            ].map((feature) => {
              const FeatureIcon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="group relative p-6 rounded-2xl bg-card text-card-foreground border border-border hover:border-primary/50 hover:-translate-y-1 transition-all duration-300 shadow-xs hover:shadow-md overflow-hidden"
                >
                  <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-l from-transparent via-primary to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="w-12 h-12 rounded-xl bg-primary/10 group-hover:bg-primary group-hover:text-primary-foreground text-primary flex items-center justify-center mb-4 transition-colors duration-300">
                    <FeatureIcon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section
          id="architecture"
          className="py-20 bg-muted/50 border-y border-border"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                معماری عملکرد سامانه NAPCO
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base">
                از لحظه عبور خودرو از روی آسفالت تا نمایش گزارش در داشبورد
                مدیریتی
              </p>
            </div>

            <div className="relative grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="hidden md:block absolute top-11 inset-x-16 h-px bg-gradient-to-l from-primary/40 via-border to-primary/40 pointer-events-none" />
              {[
                {
                  step: "۰۱",
                  title: "نصب در سطح آسفالت",
                  desc: "قرارگیری کپسول سنسور در عمق استاندارد جاده و کالیبراسیون خودکار میدان مغناطیسی.",
                  icon: Cpu,
                },
                {
                  step: "۰۲",
                  title: "تشخیص عبور و سرعت",
                  desc: "ثبت تغییرات میدان مغناطیسی هنگام عبور وسیله نقلیه و استخراج سرعت و کلاس خودرو.",
                  icon: Activity,
                },
                {
                  step: "۰۳",
                  title: "تگ‌گذاری GPS و ارسال",
                  desc: "افزودن مختصات دقیق و زمان ماهواره‌ای به بسته داده و ارسال امن به سرور مرکزی.",
                  icon: Radio,
                },
                {
                  step: "۰۴",
                  title: "پایش و گزارش‌گیری",
                  desc: "نمایش زنده روی نقشه، صدور هشدارهای سرعت غیرمجاز و خروجی‌های آماری راهداری.",
                  icon: ShieldCheck,
                },
              ].map((item) => {
                const StepIcon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="group relative p-6 rounded-2xl bg-card text-card-foreground border border-border hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 shadow-xs"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-primary/15 text-primary">
                        مرحله {item.step}
                      </span>
                      <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary text-muted-foreground transition-colors">
                        <StepIcon className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="font-bold text-base mb-2 text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-bl from-card via-card to-primary/10 text-card-foreground border border-primary/25 p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-md relative overflow-hidden">
            <div className="absolute -left-20 -bottom-20 w-72 h-72 bg-primary/15 blur-3xl rounded-full pointer-events-none" />
            <div className="absolute -right-16 -top-16 w-56 h-56 bg-[var(--chart-2)]/10 blur-3xl rounded-full pointer-events-none" />

            <div className="space-y-3 text-center lg:text-right max-w-2xl relative">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                آماده پایش هوشمند محورهای مواصلاتی هستید؟
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                وضعیت سنسورهای نصب‌شده در سطح شهر و جاده‌ها را به‌صورت زنده روی
                نقشه بررسی کنید یا گزارش‌های تجمیعی تردد را دریافت نمایید.
              </p>
              <div className="flex flex-wrap justify-center lg:justify-start gap-4 pt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  پشتیبانی ۲۴ ساعته نودها
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  خروجی Excel و API
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0 relative">
              <a
                href="/account"
                className="px-7 py-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm sm:text-base text-center transition-all shadow-md shadow-primary/20"
              >
                مشاهده نقشه زنده سنسورها
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-xs sm:text-sm text-muted-foreground">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-bold text-foreground">
            NAPCO Smart Traffic Telemetry
          </div>
          <div>سامانه هوشمند ترددشمار جاده‌ای و پایش ترافیک</div>
        </div>
      </footer>
    </div>
  );
}
