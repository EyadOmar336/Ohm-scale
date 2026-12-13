import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  Flame,
  Ruler,
  XCircle,
} from 'lucide-react';
import { formatCleanNumber } from '../lib/resistor';
import { useAppSettings } from '../lib/i18n';

type ToolTab = 'multimeter' | 'wattage' | 'smd-sizes';
type OhmUnit = 'Ω' | 'kΩ' | 'MΩ';
type PowerCalcMode = 'voltage' | 'current';
type CurrentUnit = 'mA' | 'A';

interface EngineeringToolsSectionProps {
  activeOhms: number | null;
  activeTolerancePercent: number | null;
}

interface SmdPackageSpec {
  imperial: string;
  metric: string;
  lengthMm: number;
  widthMm: number;
  maxWatts: string;
  maxVoltage: string;
  usageAr: string;
  usageEn: string;
}

const SMD_PACKAGES: SmdPackageSpec[] = [
  {
    imperial: '0201',
    metric: '0603',
    lengthMm: 0.6,
    widthMm: 0.3,
    maxWatts: '0.05 W (1/20 W)',
    maxVoltage: '25 V',
    usageAr: 'دقيق جداً — شائع في لوحات الهواتف الذكية والساعات، ويتطلب مجهر وهوت إير.',
    usageEn: 'Ultra-miniature — common on smartphone PCBs; requires microscope and hot air.',
  },
  {
    imperial: '0402',
    metric: '1005',
    lengthMm: 1.0,
    widthMm: 0.5,
    maxWatts: '0.063 W (1/16 W)',
    maxVoltage: '50 V',
    usageAr: 'كثيف الاستخدام في اللابتوب والراوتر وكروت الإشارة منخفضة التيار.',
    usageEn: 'Widely used in laptops, routers, and low-current signal lines.',
  },
  {
    imperial: '0603',
    metric: '1608',
    lengthMm: 1.6,
    widthMm: 0.8,
    maxWatts: '0.1 W (1/10 W)',
    maxVoltage: '50 – 75 V',
    usageAr: 'المقاس القياسي الأشهر في معظم اللوحات، ويمكن لحامه يدوياً بملقاط ورأس كاوية رفيع.',
    usageEn: 'Most common general-purpose size; solderable by hand with fine tip and tweezers.',
  },
  {
    imperial: '0805',
    metric: '2012',
    lengthMm: 2.0,
    widthMm: 1.25,
    maxWatts: '0.125 W (1/8 W)',
    maxVoltage: '150 V',
    usageAr: 'مريح جداً في اللحام اليدوي ومناسب لمقاومات السحب والتغذية الخفيفة.',
    usageEn: 'Very comfortable for hand soldering; great for pull-ups and light power paths.',
  },
  {
    imperial: '1206',
    metric: '3216',
    lengthMm: 3.2,
    widthMm: 1.6,
    maxWatts: '0.25 W (1/4 W)',
    maxVoltage: '200 V',
    usageAr: 'يعادل قدرة ربع واط السلكية؛ مثالي لدوائر الـ LED والتطبيقات متوسطة التيار.',
    usageEn: 'Equivalent to 1/4W axial power; ideal for LED current limiting and medium loads.',
  },
  {
    imperial: '1210',
    metric: '3225',
    lengthMm: 3.2,
    widthMm: 2.5,
    maxWatts: '0.5 W (1/2 W)',
    maxVoltage: '200 V',
    usageAr: 'مقاس نصف واط عريض — يتحمل تيارات أعلى من 1206 مع تبديد حراري أفضل.',
    usageEn: 'Wide 1/2W chip — handles higher power than 1206 with better heat dissipation.',
  },
  {
    imperial: '2010',
    metric: '5025',
    lengthMm: 5.0,
    widthMm: 2.5,
    maxWatts: '0.75 W (3/4 W)',
    maxVoltage: '200 V',
    usageAr: 'يُستخدم في دوائر الباور وقياسات التيار متوسطة القدرة.',
    usageEn: 'Common in power supplies and medium-power current sensing stages.',
  },
  {
    imperial: '2512',
    metric: '6332',
    lengthMm: 6.3,
    widthMm: 3.2,
    maxWatts: '1 W – 2 W',
    maxVoltage: '200 – 250 V',
    usageAr: 'أكبر مقاس SMD شائع — يُستخدم كمقاومة إحساس بالتيار (Shunt) وفي شواحن الباور.',
    usageEn: 'Largest standard SMD resistor — used for current-sense shunts and chargers.',
  },
];

const TOLERANCE_OPTIONS = [0.1, 0.25, 0.5, 1, 2, 5, 10, 20];

const STANDARD_WATT_RATINGS = [
  { watts: 0.125, labelAr: '0.125 واط (1/8 W)', labelEn: '0.125 W (1/8 W)' },
  { watts: 0.25, labelAr: '0.25 واط (1/4 W — الأكثر شيوعاً)', labelEn: '0.25 W (1/4 W standard)' },
  { watts: 0.5, labelAr: '0.5 واط (1/2 W)', labelEn: '0.5 W (1/2 W)' },
  { watts: 1, labelAr: '1 واط (أكسيد معدني)', labelEn: '1 W (Metal Oxide)' },
  { watts: 2, labelAr: '2 واط (حرارية)', labelEn: '2 W (Power Film)' },
  { watts: 3, labelAr: '3 واط (خزفية / سلكية)', labelEn: '3 W (Ceramic / Wirewound)' },
  { watts: 5, labelAr: '5 واط (خزفية إسمنتية)', labelEn: '5 W (Ceramic Cement)' },
  { watts: 10, labelAr: '10 واط (خزفية إسمنتية)', labelEn: '10 W (Ceramic Cement)' },
  { watts: 20, labelAr: '20 واط (حرارية بمشتت)', labelEn: '20 W (Heatsink / Wirewound)' },
];

function unitMultiplier(unit: OhmUnit): number {
  if (unit === 'kΩ') return 1_000;
  if (unit === 'MΩ') return 1_000_000;
  return 1;
}

function splitToUnit(ohms: number): { valueStr: string; unit: OhmUnit } {
  if (!Number.isFinite(ohms) || ohms < 0) return { valueStr: '0', unit: 'Ω' };
  if (ohms >= 1_000_000) {
    return {
      valueStr: String(Number((ohms / 1_000_000).toPrecision(6))),
      unit: 'MΩ',
    };
  }
  if (ohms >= 1_000) {
    return {
      valueStr: String(Number((ohms / 1_000).toPrecision(6))),
      unit: 'kΩ',
    };
  }
  return {
    valueStr: String(Number(ohms.toPrecision(6))),
    unit: 'Ω',
  };
}

function formatAutoOhms(ohms: number): string {
  if (!Number.isFinite(ohms)) return '—';
  if (ohms >= 1_000_000) return `${formatCleanNumber(ohms / 1_000_000, 3)} MΩ`;
  if (ohms >= 1_000) return `${formatCleanNumber(ohms / 1_000, 3)} kΩ`;
  return `${formatCleanNumber(ohms, 3)} Ω`;
}

export const EngineeringToolsSection: React.FC<EngineeringToolsSectionProps> = ({
  activeOhms,
  activeTolerancePercent,
}) => {
  const { lang } = useAppSettings();
  const isAr = lang === 'ar';

  const [activeTab, setActiveTab] = useState<ToolTab>('multimeter');

  // Tool 1: Multimeter health check state
  const initialSplit = splitToUnit(activeOhms ?? 4700);
  const [nomInput, setNomInput] = useState<string>(initialSplit.valueStr);
  const [nomUnit, setNomUnit] = useState<OhmUnit>(initialSplit.unit);
  const [nomTol, setNomTol] = useState<number>(activeTolerancePercent ?? 5);
  const [measInput, setMeasInput] = useState<string>(initialSplit.valueStr);
  const [measUnit, setMeasUnit] = useState<OhmUnit>(initialSplit.unit);

  // Tool 2: Safe Wattage & Heat calculator state
  const [powerMode, setPowerMode] = useState<PowerCalcMode>('voltage');
  const [pwrResInput, setPwrResInput] = useState<string>(initialSplit.valueStr);
  const [pwrResUnit, setPwrResUnit] = useState<OhmUnit>(initialSplit.unit);
  const [voltageInput, setVoltageInput] = useState<string>('12');
  const [sourceVoltageInput, setSourceVoltageInput] = useState<string>('12');
  const [currentInput, setCurrentInput] = useState<string>('5');
  const [currentUnit, setCurrentUnit] = useState<CurrentUnit>('mA');

  // Tool 3: SMD Package Size selector
  const [selectedPkgCode, setSelectedPkgCode] = useState<string>('0805');

  const handleSyncActiveToMultimeter = () => {
    if (activeOhms === null) return;
    const split = splitToUnit(activeOhms);
    setNomInput(split.valueStr);
    setNomUnit(split.unit);
    if (activeTolerancePercent !== null) {
      setNomTol(activeTolerancePercent);
    }
  };

  const handleSyncActiveToWattage = () => {
    if (activeOhms === null) return;
    const split = splitToUnit(activeOhms);
    setPwrResInput(split.valueStr);
    setPwrResUnit(split.unit);
  };

  // Compute Multimeter Diagnosis
  const multimeterDiag = useMemo(() => {
    const nomVal = Number(nomInput);
    const measVal = Number(measInput);
    if (
      !Number.isFinite(nomVal) ||
      nomVal < 0 ||
      !Number.isFinite(measVal) ||
      measVal < 0 ||
      nomInput.trim() === '' ||
      measInput.trim() === ''
    ) {
      return null;
    }

    const nomOhms = nomVal * unitMultiplier(nomUnit);
    const measOhms = measVal * unitMultiplier(measUnit);

    if (nomOhms === 0) {
      const okJumper = measOhms <= 0.5;
      return {
        status: okJumper ? ('pass' as const) : ('fail' as const),
        title: okJumper
          ? isAr
            ? 'سليمة — مقاومة صفرية موصّلة جيداً'
            : 'Healthy — Good Zero-Ohm Jumper'
          : isAr
            ? 'تالفة — مقاومة عالية في مسار صفري'
            : 'Faulty — High Resistance on 0Ω Jumper',
        detail: okJumper
          ? isAr
            ? 'القراءة قريبة من الصفر، ما يؤكد سلامة التوصيل.'
            : 'Reading is near zero, confirming proper continuity.'
          : isAr
            ? 'المقاومة الصفرية يجب أن تقيس أقل من 0.5 أوم. يجب استبدالها.'
            : 'A 0Ω jumper should read below 0.5 Ω. Replace it.',
        deviationStr: '—',
        minOhms: 0,
        maxOhms: 0.5,
        gaugeRatio: Math.min(1, measOhms / 1),
        inRange: okJumper,
      };
    }

    const minOhms = nomOhms * (1 - nomTol / 100);
    const maxOhms = nomOhms * (1 + nomTol / 100);
    const errorPct = ((measOhms - nomOhms) / nomOhms) * 100;
    const absPct = Math.abs(errorPct);
    const sign = errorPct >= 0 ? '+' : '';
    const deviationStr = `${sign}${errorPct.toFixed(2)}%`;

    // Position on visual scale from -1.5*tol to +1.5*tol around nominal
    const span = Math.max(nomTol * 1.5, 5);
    const clampedPct = Math.max(-span, Math.min(span, errorPct));
    const gaugeRatio = (clampedPct + span) / (2 * span);

    if (measOhms <= 0.05 && nomOhms >= 10) {
      return {
        status: 'fail' as const,
        title: isAr ? 'قِصَر (شورت) أو مسار موازٍ على البوردة' : 'Short Circuit or Parallel Path',
        detail: isAr
          ? 'القراءة قريبة جداً من الصفر مقارنة بالقيمة الاسمية. ارفع أحد طرفي المقاومة وأعد القياس.'
          : 'Reading is near zero relative to rated value. Lift one leg from the PCB and re-test.',
        deviationStr,
        minOhms,
        maxOhms,
        gaugeRatio: 0,
        inRange: false,
      };
    }

    if (absPct <= nomTol) {
      return {
        status: 'pass' as const,
        title: isAr ? 'سليمة ومطابقة للمواصفات' : 'Healthy — Within Tolerance',
        detail: isAr
          ? `القيمة المقاسة تقع داخل مدى السماح المسموح (±${nomTol}%) ولا تحتاج إلى تغيير.`
          : `Measured resistance falls safely inside ±${nomTol}% tolerance.`,
        deviationStr,
        minOhms,
        maxOhms,
        gaugeRatio,
        inRange: true,
      };
    }

    if (absPct <= nomTol * 1.35) {
      return {
        status: 'warn' as const,
        title: isAr ? 'انحراف طفيف — قريبة من الحد المسموح' : 'Borderline — Slight Drift',
        detail: isAr
          ? 'تجاوزت نسبة السماح بقليل؛ يُفضّل فك أحد طرفيها للتحقق أو استبدالها في دوائر الجهد الحساسة.'
          : 'Slightly outside rated tolerance; test out-of-circuit or replace in precision stages.',
        deviationStr,
        minOhms,
        maxOhms,
        gaugeRatio,
        inRange: false,
      };
    }

    if (measOhms > maxOhms) {
      return {
        status: 'fail' as const,
        title: isAr ? 'تالفة — القيمة أعلى من الحد المسموح' : 'Faulty — Drifted Too High',
        detail: isAr
          ? 'ارتفاع المقاومة يدل غالباً على تلف حراري أو تشقق داخلي، ويجب استبدالها بأخرى جديدة.'
          : 'High resistance indicates thermal stress or an opening resistor; replace it.',
        deviationStr,
        minOhms,
        maxOhms,
        gaugeRatio: 1,
        inRange: false,
      };
    }

    return {
      status: 'fail' as const,
      title: isAr ? 'تالفة أو متأثرة بمسار موازٍ — القيمة منخفضة' : 'Faulty or Parallel Load — Too Low',
      detail: isAr
        ? 'إذا كنت تقيسها وهي راكبة على اللوحة فافصل طرفاً واحداً وأعد الفحص؛ وإن بقيت منخفضة فاستبدلها.'
        : 'If measured in-circuit, lift one leg and re-check; replace if it still reads too low.',
      deviationStr,
      minOhms,
      maxOhms,
      gaugeRatio: 0,
      inRange: false,
    };
  }, [isAr, measInput, measUnit, nomInput, nomTol, nomUnit]);

  // Compute Safe Wattage Diagnosis
  const powerDiag = useMemo(() => {
    const rVal = Number(pwrResInput);
    if (!Number.isFinite(rVal) || rVal <= 0 || pwrResInput.trim() === '') {
      return null;
    }
    const ohms = rVal * unitMultiplier(pwrResUnit);

    let watts = 0;
    let amps = 0;
    let vDrop = 0;
    let sourceVolts: number | null = null;
    let vRemaining: number | null = null;
    let maxAmpsAtSource: number | null = null;
    let exceedsSource = false;

    if (powerMode === 'voltage') {
      const v = Number(voltageInput);
      if (!Number.isFinite(v) || v < 0 || voltageInput.trim() === '') return null;
      vDrop = v;
      amps = vDrop / ohms;
      watts = (vDrop * vDrop) / ohms;
    } else {
      const iRaw = Number(currentInput);
      if (!Number.isFinite(iRaw) || iRaw < 0 || currentInput.trim() === '') return null;
      amps = currentUnit === 'mA' ? iRaw / 1_000 : iRaw;
      vDrop = amps * ohms;
      watts = amps * amps * ohms;

      const sVal = Number(sourceVoltageInput);
      if (sourceVoltageInput.trim() !== '' && Number.isFinite(sVal) && sVal >= 0) {
        sourceVolts = sVal;
        maxAmpsAtSource = sourceVolts / ohms;
        if (vDrop > sourceVolts + 1e-9) {
          exceedsSource = true;
          vRemaining = 0;
        } else {
          vRemaining = Math.max(0, sourceVolts - vDrop);
        }
      }
    }

    const recommendedTarget = watts * 2;
    const matchedRating =
      STANDARD_WATT_RATINGS.find((r) => r.watts >= recommendedTarget) ?? null;

    const quarterWattLoadPct = (watts / 0.25) * 100;
    const quarterWattOverloaded = watts > 0.22;
    const quarterWattWarm = watts > 0.125 && watts <= 0.22;
    const highHeat = watts >= 0.8;

    return {
      ohms,
      watts,
      milliWatts: watts * 1_000,
      amps,
      milliAmps: amps * 1_000,
      vDrop,
      sourceVolts,
      vRemaining,
      maxAmpsAtSource,
      exceedsSource,
      recommendedTarget,
      matchedRating,
      quarterWattLoadPct,
      quarterWattOverloaded,
      quarterWattWarm,
      highHeat,
    };
  }, [
    currentInput,
    currentUnit,
    powerMode,
    pwrResInput,
    pwrResUnit,
    sourceVoltageInput,
    voltageInput,
  ]);

  const selectedPkg =
    SMD_PACKAGES.find((p) => p.imperial === selectedPkgCode) ?? SMD_PACKAGES[3];

  return (
    <section id="diagnostics-tools" className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {isAr
              ? 'أدوات الفحص والقدرة ودليل مقاسات SMD'
              : 'Multimeter Check, Wattage & SMD Size Guide'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? 'افحص سلامة المقاومة بالأفوميتر، واحسب قدرة الواط الآمنة لمنع الاحتراق، وتعرّف على مقاسات قطع الـ SMD.'
              : 'Verify resistor health with your multimeter, calculate safe wattage derating, and inspect SMD footprint sizes.'}
          </p>
        </div>

        {/* Tool Switcher */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('multimeter')}
            className={`inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'multimeter'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'فحص الأفوميتر' : 'Multimeter Check'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wattage')}
            className={`inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'wattage'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'القدرة الآمنة (الواط)' : 'Safe Wattage'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('smd-sizes')}
            className={`inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'smd-sizes'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'مقاسات SMD' : 'SMD Sizes'}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: MULTIMETER HEALTH CHECK */}
      {activeTab === 'multimeter' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {isAr ? 'بيانات المقاومة والقياس' : 'Rated & Measured Values'}
              </span>
              {activeOhms !== null && (
                <button
                  type="button"
                  onClick={handleSyncActiveToMultimeter}
                  className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1.5 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowDownToLine className="h-3 w-3" aria-hidden="true" />
                  <span>{isAr ? 'جلب المقاومة الحالية' : 'Use Active Resistor'}</span>
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="mm-nom-input"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {isAr ? 'القيمة المكتوبة أو الملوّنة على المقاومة' : 'Rated Resistor Value'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="mm-nom-input"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  dir="ltr"
                  value={nomInput}
                  onChange={(e) => setNomInput(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                />
                <select
                  aria-label={isAr ? 'وحدة القيمة الاسمية' : 'Rated Unit'}
                  dir="ltr"
                  value={nomUnit}
                  onChange={(e) => setNomUnit(e.target.value as OhmUnit)}
                  className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:outline-none cursor-pointer"
                >
                  <option value="Ω">Ω</option>
                  <option value="kΩ">kΩ</option>
                  <option value="MΩ">MΩ</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="mm-tol-select"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {isAr ? 'نسبة السماح المسموحة' : 'Tolerance Band'}
              </label>
              <select
                id="mm-tol-select"
                dir="ltr"
                value={nomTol}
                onChange={(e) => setNomTol(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:outline-none cursor-pointer"
              >
                {TOLERANCE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    ±{t}%
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mm-meas-input"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {isAr ? 'القراءة الظاهرة على شاشة الأفوميتر' : 'Measured Value on Multimeter'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="mm-meas-input"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  dir="ltr"
                  value={measInput}
                  onChange={(e) => setMeasInput(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                />
                <select
                  aria-label={isAr ? 'وحدة القياس' : 'Measured Unit'}
                  dir="ltr"
                  value={measUnit}
                  onChange={(e) => setMeasUnit(e.target.value as OhmUnit)}
                  className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:outline-none cursor-pointer"
                >
                  <option value="Ω">Ω</option>
                  <option value="kΩ">kΩ</option>
                  <option value="MΩ">MΩ</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 lg:col-span-7 lg:border-t-0 lg:border-s lg:pt-0 lg:ps-6">
            {multimeterDiag ? (
              <>
                <div
                  className={`rounded-lg border p-4 ${
                    multimeterDiag.status === 'pass'
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                      : multimeterDiag.status === 'warn'
                        ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100'
                        : 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold">
                    {multimeterDiag.status === 'pass' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : multimeterDiag.status === 'warn' ? (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                    )}
                    <span>{multimeterDiag.title}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed opacity-90">
                    {multimeterDiag.detail}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3">
                    <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {isAr ? 'نسبة الانحراف' : 'Measured Deviation'}
                    </span>
                    <span
                      dir="ltr"
                      className={`mt-1 block font-mono text-lg font-bold tabular-nums ${
                        multimeterDiag.status === 'pass'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : multimeterDiag.status === 'warn'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-rose-700 dark:text-rose-400'
                      } ${isAr ? 'text-right' : 'text-left'}`}
                    >
                      {multimeterDiag.deviationStr}
                    </span>
                  </div>

                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3 sm:col-span-2">
                    <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {isAr ? 'المدى المقبول للفحص' : 'Acceptable Range'}
                    </span>
                    <span
                      dir="ltr"
                      className={`mt-1 block font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums ${
                        isAr ? 'text-right' : 'text-left'
                      }`}
                    >
                      {formatAutoOhms(multimeterDiag.minOhms)} –{' '}
                      {formatAutoOhms(multimeterDiag.maxOhms)}
                    </span>
                  </div>
                </div>

                {/* Tolerance Scale Gauge */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{isAr ? 'الحد الأدنى' : 'Min'}</span>
                    <span>{isAr ? 'القيمة المثالية' : 'Nominal'}</span>
                    <span>{isAr ? 'الحد الأعلى' : 'Max'}</span>
                  </div>
                  <div
                    dir="ltr"
                    className="relative h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                  >
                    {/* Safe Tolerance Band: middle 66.7% */}
                    <div
                      className="absolute inset-y-0 bg-emerald-500/25 dark:bg-emerald-500/30 border-x border-emerald-500/60"
                      style={{ left: '16.667%', width: '66.667%' }}
                    />
                    {/* Nominal Center Tick */}
                    <div
                      className="absolute inset-y-0 w-0.5 bg-slate-500/60"
                      style={{ left: '50%' }}
                    />
                    {/* Measured Needle */}
                    <div
                      className={`absolute top-0 bottom-0 w-2 -translate-x-1/2 rounded-full ${
                        multimeterDiag.status === 'pass'
                          ? 'bg-emerald-600'
                          : multimeterDiag.status === 'warn'
                            ? 'bg-amber-500'
                            : 'bg-rose-600'
                      }`}
                      style={{
                        left: `${Math.max(2, Math.min(98, multimeterDiag.gaugeRatio * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'نصيحة فنية: للحصول على قراءة دقيقة بالأفوميتر، افصل أحد طرفي المقاومة عن اللوحة قبل القياس لتجنّب تأثر القراءة بالمكونات المتصلة على التوازي.'
                    : 'Tip: For accurate multimeter readings, lift at least one lead from the PCB so parallel components do not skew the measurement.'}
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'أدخل القيمة الاسمية وقراءة الأفوميتر لعرض نتيجة الفحص.'
                  : 'Enter rated and measured values to view the health check.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SAFE WATTAGE & HEAT CALCULATOR */}
      {activeTab === 'wattage' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {isAr ? 'معطيات الدائرة الكهربائية' : 'Circuit Parameters'}
              </span>
              {activeOhms !== null && activeOhms > 0 && (
                <button
                  type="button"
                  onClick={handleSyncActiveToWattage}
                  className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1.5 rounded-md border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowDownToLine className="h-3 w-3" aria-hidden="true" />
                  <span>{isAr ? 'جلب المقاومة الحالية' : 'Use Active Resistor'}</span>
                </button>
              )}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {isAr ? 'طريقة الحساب' : 'Calculation Input'}
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
                <button
                  type="button"
                  onClick={() => setPowerMode('voltage')}
                  className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    powerMode === 'voltage'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isAr ? 'جهد مباشر على المقاومة' : 'Direct Voltage on R'}
                </button>
                <button
                  type="button"
                  onClick={() => setPowerMode('current')}
                  className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    powerMode === 'current'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isAr ? 'تيار الحمل والمصدر' : 'Load Current & Source'}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="pwr-res-input"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {isAr ? 'قيمة المقاومة' : 'Resistance'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="pwr-res-input"
                  type="number"
                  min="0.001"
                  step="any"
                  inputMode="decimal"
                  dir="ltr"
                  value={pwrResInput}
                  onChange={(e) => setPwrResInput(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                />
                <select
                  aria-label={isAr ? 'وحدة المقاومة' : 'Resistance Unit'}
                  dir="ltr"
                  value={pwrResUnit}
                  onChange={(e) => setPwrResUnit(e.target.value as OhmUnit)}
                  className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:outline-none cursor-pointer"
                >
                  <option value="Ω">Ω</option>
                  <option value="kΩ">kΩ</option>
                  <option value="MΩ">MΩ</option>
                </select>
              </div>
            </div>

            {powerMode === 'voltage' ? (
              <div>
                <label
                  htmlFor="pwr-volt-input"
                  className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  {isAr ? 'الجهد المطبّق مباشرة على طرفَي المقاومة (فولت)' : 'Voltage Across Resistor Leads (V)'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="pwr-volt-input"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    dir="ltr"
                    value={voltageInput}
                    onChange={(e) => setVoltageInput(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                  />
                  <span
                    dir="ltr"
                    className="flex min-h-[44px] items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-mono text-sm font-semibold text-slate-700 dark:text-slate-200 shrink-0"
                  >
                    V
                  </span>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="pwr-source-volt-input"
                    className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    {isAr ? 'جهد المصدر الأساسي (فولت)' : 'Supply Voltage (V)'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="pwr-source-volt-input"
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      dir="ltr"
                      value={sourceVoltageInput}
                      onChange={(e) => setSourceVoltageInput(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                    />
                    <span
                      dir="ltr"
                      className="flex min-h-[44px] items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-mono text-sm font-semibold text-slate-700 dark:text-slate-200 shrink-0"
                    >
                      V
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pwr-curr-input"
                    className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    {isAr ? 'التيار الذي يسحبه الحمل عبر المقاومة' : 'Load Current Through Resistor'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="pwr-curr-input"
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      dir="ltr"
                      value={currentInput}
                      onChange={(e) => setCurrentInput(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                    />
                    <select
                      aria-label={isAr ? 'وحدة التيار' : 'Current Unit'}
                      dir="ltr"
                      value={currentUnit}
                      onChange={(e) => setCurrentUnit(e.target.value as CurrentUnit)}
                      className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:outline-none cursor-pointer"
                    >
                      <option value="mA">mA</option>
                      <option value="A">A</option>
                    </select>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 lg:col-span-7 lg:border-t-0 lg:border-s lg:pt-0 lg:ps-6">
            {powerDiag ? (
              <>
                <div className="rounded-lg border border-blue-200 dark:border-blue-900/70 bg-blue-50/50 dark:bg-blue-950/35 p-4">
                  <span className="block text-xs font-medium text-blue-900 dark:text-blue-200">
                    {isAr
                      ? 'القدرة الآمنة الموصى بشرائها (بهامش أمان ×2)'
                      : 'Recommended Safe Wattage (with 2× safety margin)'}
                  </span>
                  <div className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    {powerDiag.matchedRating
                      ? isAr
                        ? powerDiag.matchedRating.labelAr
                        : powerDiag.matchedRating.labelEn
                      : isAr
                        ? `أكثر من 20 واط (يلزم ${formatCleanNumber(powerDiag.recommendedTarget, 2)} واط)`
                        : `> 20 W (needs ${formatCleanNumber(powerDiag.recommendedTarget, 2)} W)`}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3">
                    <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {isAr ? 'القدرة الفعلية المستهلكة' : 'Actual Power'}
                    </span>
                    <span
                      dir="ltr"
                      className={`mt-1 block font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums ${
                        isAr ? 'text-right' : 'text-left'
                      }`}
                    >
                      {powerDiag.watts >= 1
                        ? `${formatCleanNumber(powerDiag.watts, 3)} W`
                        : `${formatCleanNumber(powerDiag.milliWatts, 2)} mW`}
                    </span>
                    <span
                      dir="ltr"
                      className={`mt-0.5 block font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums ${
                        isAr ? 'text-right' : 'text-left'
                      }`}
                    >
                      {formatCleanNumber(powerDiag.watts, 4)} W
                    </span>
                  </div>

                  {powerMode === 'voltage' ? (
                    <>
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3">
                        <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {isAr ? 'التيار المار (I = V / R)' : 'Current (I = V / R)'}
                        </span>
                        <span
                          dir="ltr"
                          className={`mt-1 block font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums ${
                            isAr ? 'text-right' : 'text-left'
                          }`}
                        >
                          {powerDiag.amps >= 1
                            ? `${formatCleanNumber(powerDiag.amps, 3)} A`
                            : `${formatCleanNumber(powerDiag.milliAmps, 2)} mA`}
                        </span>
                      </div>

                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3">
                        <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {isAr ? 'نسبة الحمل من ربع واط' : 'Load vs 0.25W (1/4W)'}
                        </span>
                        <span
                          dir="ltr"
                          className={`mt-1 block font-mono text-lg font-bold tabular-nums ${
                            powerDiag.quarterWattOverloaded
                              ? 'text-rose-700 dark:text-rose-400'
                              : powerDiag.quarterWattWarm
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                          } ${isAr ? 'text-right' : 'text-left'}`}
                        >
                          {formatCleanNumber(powerDiag.quarterWattLoadPct, 1)}%
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3">
                        <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {isAr ? 'الجهد المفقود على المقاومة' : 'Voltage Drop (I × R)'}
                        </span>
                        <span
                          dir="ltr"
                          className={`mt-1 block font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums ${
                            isAr ? 'text-right' : 'text-left'
                          }`}
                        >
                          {formatCleanNumber(powerDiag.vDrop, 3)} V
                        </span>
                      </div>

                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3">
                        <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {isAr ? 'الجهد المتبقي للحمل' : 'Remaining Voltage'}
                        </span>
                        <span
                          dir="ltr"
                          className={`mt-1 block font-mono text-lg font-bold tabular-nums ${
                            powerDiag.exceedsSource
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-blue-700 dark:text-blue-400'
                          } ${isAr ? 'text-right' : 'text-left'}`}
                        >
                          {powerDiag.vRemaining !== null
                            ? `${formatCleanNumber(powerDiag.vRemaining, 3)} V`
                            : '—'}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {powerMode === 'current' && powerDiag.exceedsSource && powerDiag.maxAmpsAtSource !== null && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 p-3 text-xs text-amber-950 dark:text-amber-100">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span className="leading-relaxed">
                      {isAr
                        ? `تنبيه: عند جهد مصدر ${formatCleanNumber(powerDiag.sourceVolts ?? 0, 2)} V ومقاومة ${formatAutoOhms(powerDiag.ohms)}، أقصى تيار يمكن أن يمر هو ${
                            powerDiag.maxAmpsAtSource >= 1
                              ? `${formatCleanNumber(powerDiag.maxAmpsAtSource, 3)} A`
                              : `${formatCleanNumber(powerDiag.maxAmpsAtSource * 1_000, 2)} mA`
                          } (وعنده ينفد الجهد بالكامل على المقاومة).`
                        : `Note: With a ${formatCleanNumber(powerDiag.sourceVolts ?? 0, 2)} V source and ${formatAutoOhms(powerDiag.ohms)}, maximum possible current is ${
                            powerDiag.maxAmpsAtSource >= 1
                              ? `${formatCleanNumber(powerDiag.maxAmpsAtSource, 3)} A`
                              : `${formatCleanNumber(powerDiag.maxAmpsAtSource * 1_000, 2)} mA`
                          }.`}
                    </span>
                  </div>
                )}

                <div
                  className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                    powerDiag.quarterWattOverloaded || powerDiag.quarterWattWarm
                      ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100'
                      : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100'
                  }`}
                >
                  {powerDiag.quarterWattOverloaded || powerDiag.quarterWattWarm ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  )}
                  <span className="leading-relaxed">
                    {powerDiag.highHeat
                      ? isAr
                        ? 'تنبيه حراري: هذه القدرة عالية جداً للمقاومات العادية؛ استخدم مقاومة خزفية أو حرارية بالواط الموصى به مع ترك مسافة تهوية فوق اللوحة.'
                        : 'Thermal warning: high dissipation — use a ceramic/metal-oxide power resistor raised slightly above the PCB for airflow.'
                      : powerDiag.quarterWattOverloaded
                        ? isAr
                          ? 'تحذير: مقاومة ربع واط (0.25W) ستسخن بشدة أو تحترق في هذا الحمل؛ التزم بالقدرة الموصى بها أعلاه.'
                          : 'Warning: a standard 0.25W resistor will overheat or burn out here; use the recommended rating above.'
                        : powerDiag.quarterWattWarm
                          ? isAr
                            ? 'الحمل يتجاوز نصف قدرة مقاومة ربع واط (0.25W)، لذا يُنصح باختيار 0.5 واط حتى لا تسخن المقاومة مع التشغيل المستمر.'
                            : 'Load exceeds half of a 0.25W rating; using 0.5W is recommended to keep the resistor cool.'
                          : isAr
                            ? 'الحمل الحراري منخفض وآمن؛ تعمل مقاومة ربع واط (0.25W) القياسية بكفاءة وبرودة.'
                            : 'Thermal load is low and safe for a standard 0.25W (1/4W) resistor.'}
                  </span>
                </div>

                {powerMode === 'voltage' && (
                  <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {isAr
                      ? 'توضيح: المقاومة لا تُنقص الفولت إلا بمرور تيار عبرها (V_drop = I × R)؛ فبدون حمل يسحب تياراً يبقى الجهد عند طرفها الحر مساوياً لجهد المصدر. لمعرفة الجهد المتبقي عند توصيل حمل على التوالي، اختر وضع «تيار الحمل والمصدر».'
                      : 'Note: A resistor only drops voltage when current flows through it (V_drop = I × R). Without a connected load drawing current, an open lead stays at supply voltage. Switch to "Load Current & Source" to calculate remaining load voltage.'}
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'أدخل قيمة المقاومة والجهد أو التيار لحساب السخونة والقدرة الآمنة.'
                  : 'Enter resistance and voltage or current to compute safe wattage.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SMD PACKAGE SIZE & POWER GUIDE */}
      {activeTab === 'smd-sizes' && (
        <div className="space-y-4">
          {/* Interactive Proportional Footprint Strip */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {isAr
                  ? 'مقارنة نسبية لأحجام مقاومات SMD (انقر على أي مقاس)'
                  : 'Proportional SMD Footprint Comparison (tap any size)'}
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {selectedPkg.imperial} · {selectedPkg.lengthMm} × {selectedPkg.widthMm} mm
              </span>
            </div>

            <div
              dir="ltr"
              className="flex flex-wrap items-end justify-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4"
            >
              {SMD_PACKAGES.map((pkg) => {
                const selected = pkg.imperial === selectedPkg.imperial;
                const wPx = Math.max(12, Math.round(pkg.lengthMm * 10));
                const hPx = Math.max(7, Math.round(pkg.widthMm * 10));
                return (
                  <button
                    key={pkg.imperial}
                    type="button"
                    onClick={() => setSelectedPkgCode(pkg.imperial)}
                    className={`flex min-h-[58px] min-w-[54px] flex-col items-center justify-end gap-2 rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/60'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className="flex items-center justify-center rounded-[2px] border border-slate-400 dark:border-slate-600 bg-slate-300 dark:bg-slate-600"
                      style={{ width: `${wPx}px`, height: `${hPx}px` }}
                    >
                      <div
                        className="h-full bg-slate-900"
                        style={{ width: `${Math.max(4, Math.round(wPx * 0.62))}px` }}
                      />
                    </div>
                    <span
                      className={`font-mono text-[11px] font-bold tabular-nums ${
                        selected
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {pkg.imperial}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300">
              <span>
                <strong className="font-mono">{selectedPkg.imperial}</strong> (
                {isAr ? 'متري' : 'Metric'}{' '}
                <span className="font-mono">{selectedPkg.metric}</span>):{' '}
                {isAr ? selectedPkg.usageAr : selectedPkg.usageEn}
              </span>
              <span dir="ltr" className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
                {selectedPkg.maxWatts} · {selectedPkg.maxVoltage}
              </span>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-2.5 sm:hidden">
            {SMD_PACKAGES.map((pkg) => {
              const selected = pkg.imperial === selectedPkg.imperial;
              return (
                <button
                  key={`mob-${pkg.imperial}`}
                  type="button"
                  onClick={() => setSelectedPkgCode(pkg.imperial)}
                  className={`rounded-xl border p-3.5 text-start transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span dir="ltr" className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {pkg.imperial}{' '}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        ({pkg.metric})
                      </span>
                    </span>
                    <span dir="ltr" className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                      {pkg.maxWatts}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                    <span dir="ltr">
                      {pkg.lengthMm} × {pkg.widthMm} mm
                    </span>
                    <span dir="ltr">{pkg.maxVoltage}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full border-collapse text-start text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="px-4 py-3 text-start">{isAr ? 'المقاس (إنش)' : 'Imperial'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'الكود المتري' : 'Metric'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'الأبعاد (مم)' : 'Dimensions (mm)'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'أقصى قدرة' : 'Max Power'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'أقصى جهد' : 'Max Voltage'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'الاستخدام الشائع' : 'Typical Use'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {SMD_PACKAGES.map((pkg) => {
                  const selected = pkg.imperial === selectedPkg.imperial;
                  return (
                    <tr
                      key={pkg.imperial}
                      onClick={() => setSelectedPkgCode(pkg.imperial)}
                      className={`transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-50/60 dark:bg-blue-950/35'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <td
                        dir="ltr"
                        className={`px-4 py-2.5 font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums ${
                          isAr ? 'text-right' : 'text-left'
                        }`}
                      >
                        {pkg.imperial}
                      </td>
                      <td
                        dir="ltr"
                        className={`px-4 py-2.5 font-mono text-slate-600 dark:text-slate-400 tabular-nums ${
                          isAr ? 'text-right' : 'text-left'
                        }`}
                      >
                        {pkg.metric}
                      </td>
                      <td
                        dir="ltr"
                        className={`px-4 py-2.5 font-mono text-slate-800 dark:text-slate-200 tabular-nums ${
                          isAr ? 'text-right' : 'text-left'
                        }`}
                      >
                        {pkg.lengthMm} × {pkg.widthMm} mm
                      </td>
                      <td
                        dir="ltr"
                        className={`px-4 py-2.5 font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums ${
                          isAr ? 'text-right' : 'text-left'
                        }`}
                      >
                        {pkg.maxWatts}
                      </td>
                      <td
                        dir="ltr"
                        className={`px-4 py-2.5 font-mono text-slate-700 dark:text-slate-300 tabular-nums ${
                          isAr ? 'text-right' : 'text-left'
                        }`}
                      >
                        {pkg.maxVoltage}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-400">
                        {isAr ? pkg.usageAr : pkg.usageEn}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
