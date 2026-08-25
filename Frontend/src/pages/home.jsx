import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ArrowRight,
  ArrowUpRight,
  Ruler,
  Compass,
  FolderKanban,
  BarChart3,
  Users,
  ShieldCheck,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import HeroSection from '@/components/hero';
import TraversePlot from '@/components/TraversePlot';

const levellingSample = [
  { pt: 'BM1', bs: '1.115', is: '', fs: '', rl: '100.000' },
  { pt: 'TP1', bs: '2.005', is: '', fs: '1.885', rl: '99.230' },
  { pt: 'P2', bs: '', is: '1.430', fs: '', rl: '100.805' },
];

const secondaryFeatures = [
  {
    icon: FolderKanban,
    title: 'Projects & instruments',
    description:
      'Group your surveys under a client project, and keep track of which instruments are due for calibration.',
  },
  {
    icon: Users,
    title: 'Team & permissions',
    description:
      'Add the rest of your team to a project and decide who can edit a survey and who can only view it.',
  },
  {
    icon: BarChart3,
    title: 'Analytics dashboard',
    description:
      'See how many surveys you’ve completed, which methods you use most, and where your work is concentrated.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure by default',
    description:
      'Your login and your survey data are protected without you having to configure anything yourself.',
  },
];

const audiences = [
  {
    title: 'Independent surveyors',
    description:
      'Run levelling and traverse jobs for clients without spreadsheets or manual reduction.',
  },
  {
    title: 'Survey firms & consultancies',
    description:
      'Keep every project, instrument, and team member organized in one shared place.',
  },
  {
    title: 'Site & construction engineers',
    description:
      'Check levels and boundaries on active sites and track survey history over time.',
  },
];

const pipeline = [
  { label: 'Create project', detail: 'instruments + members' },
  { label: 'Enter readings', detail: 'BS / IS / FS or bearings' },
  { label: 'Calculate automatically', detail: 'RL, closure, adjustment' },
  { label: 'Review & track', detail: 'profiles, dashboard' },
];

const faqs = [
  {
    question: 'What kind of surveys can I do with Surveyor?',
    answer:
      "Two kinds. Levelling surveys, which work out how much higher or lower one point is than another, using either the Height of Collimation or Rise & Fall method, with support for cross sections and long profiles. And traverse surveys, which work out the coordinates of a series of points, for open, closed, and loop traverses, with Compass or Transit adjustment built in.",
  },
  {
    question: 'Does it check my work for mistakes?',
    answer:
      "Yes. As you enter your field readings, Surveyor checks the arithmetic automatically and works out your closing error, so you can catch a mistake before it becomes a problem on site rather than back at the office.",
  },
  {
    question: 'Can my whole team use it, not just me?',
    answer:
      'Yes. You can group surveys under a project, add your team members to it, and control what each person is allowed to do. For example, who can edit a survey and who can only view it.',
  },
  {
    question: 'Is there a mobile app, or does it work offline?',
    answer:
      "Not yet. Right now Surveyor is a website you open in a browser, and you'll need an internet connection to use it. There's no dedicated phone app or offline field mode at this stage.",
  },
  {
    question: 'Is my survey data safe?',
    answer:
      "Yes. Your account is protected by a secure login system, your password is never stored in plain text, and your data travels over an encrypted connection. Only people you've added to a project can see its surveys.",
  },
  {
    question: 'What does it cost?',
    answer:
      "Nothing right now. Surveyor is free to use, with no paid plans or hidden limits. If you'd rather run it on your own server, the code is open for that too.",
  },
  {
    question: 'Does it work with AutoCAD or GIS software?',
    answer:
      "Not at the moment. Surveyor is focused on doing the levelling and traverse calculations and keeping your survey records organized. It doesn't yet import or export to CAD or GIS formats.",
  },
];

const navLinks = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#faq', label: 'FAQ' },
];

const dotGrid = (color) => ({
  backgroundImage: `radial-gradient(${color} 1px, transparent 1px)`,
  backgroundSize: '18px 18px',
});

const CornerMarks = ({ color = '#d1d5db' }) => (
  <>
    {[
      'top-3 left-3',
      'top-3 right-3 rotate-90',
      'bottom-3 left-3 -rotate-90',
      'bottom-3 right-3 rotate-180',
    ].map((pos) => (
      <svg
        key={pos}
        className={`absolute ${pos} h-4 w-4 pointer-events-none`}
        viewBox="0 0 16 16"
      >
        <path d="M1 8 L1 1 L8 1" fill="none" stroke={color} strokeWidth="1.5" />
      </svg>
    ))}
  </>
);

const TickRule = () => (
  <div className="w-full h-6 overflow-hidden" aria-hidden="true">
    <svg width="100%" height="100%" preserveAspectRatio="none">
      <defs>
        <pattern id="ticks" width="16" height="24" patternUnits="userSpaceOnUse">
          <line x1="0.5" y1="24" x2="0.5" y2="10" stroke="#e5e7eb" strokeWidth="1" />
          <line x1="8.5" y1="24" x2="8.5" y2="17" stroke="#e5e7eb" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ticks)" />
    </svg>
  </div>
);

const MiniTable = ({ columns, rows }) => (
  <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
    <div className="grid text-[11px] font-mono text-gray-400 uppercase tracking-wide bg-gray-50 px-4 py-2" style={{ gridTemplateColumns: `repeat(${columns.length}, 1fr)` }}>
      {columns.map((c) => (
        <span key={c}>{c}</span>
      ))}
    </div>
    <div className="divide-y divide-gray-100">
      {rows.map((row, i) => (
        <div
          key={i}
          className="grid px-4 py-2.5 text-sm font-mono text-gray-800"
          style={{ gridTemplateColumns: `repeat(${columns.length}, 1fr)` }}
        >
          {Object.values(row).map((v, j) => (
            <span key={j}>{v}</span>
          ))}
        </div>
      ))}
    </div>
  </div>
);

const LandingPage = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="bg-white min-h-screen">
      {/* Navigation */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-md border-gray-100 py-3'
            : 'bg-[#faf7f0]/90 backdrop-blur-sm border-transparent py-4'
        }`}
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <span className="text-lg font-bold text-gray-900 tracking-tight">
              <span className="text-yellow-500">S</span>urveyor
            </span>
            <nav className="hidden md:flex items-center space-x-8">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-gray-600 hover:text-gray-900 font-medium text-sm transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="hidden md:flex items-center space-x-6">
              <NavLink
                to="/login"
                className="text-gray-600 hover:text-gray-900 font-medium text-sm transition-colors"
              >
                Log in
              </NavLink>
              <NavLink to="/register">
                <Button className="bg-gray-900 hover:bg-black text-white font-medium rounded-lg h-9 px-4 text-sm">
                  Sign up free
                </Button>
              </NavLink>
            </div>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:bg-gray-100"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <motion.div
            className="md:hidden bg-white border-t border-gray-100"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ duration: 0.2 }}
          >
            <div className="pt-2 pb-3 space-y-1 px-4 sm:px-6">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="block py-2 px-3 text-gray-700 hover:bg-gray-50 rounded-md font-medium"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="pt-4 pb-3 border-t border-gray-100 px-4 sm:px-6 flex items-center space-x-3">
              <NavLink
                to="/login"
                className="block w-full text-center px-4 py-2 text-gray-700 font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                Log in
              </NavLink>
              <NavLink to="/register" className="block w-full" onClick={() => setIsMenuOpen(false)}>
                <Button className="w-full bg-gray-900 hover:bg-black text-white font-medium rounded-lg">
                  Sign up free
                </Button>
              </NavLink>
            </div>
          </motion.div>
        )}
      </header>

      <div className="h-16"></div>

      {/* Hero (full-bleed panel handled inside) */}
      <HeroSection />

      {/* Features — alternating rows, not a uniform card grid */}
      <section
        id="features"
        className="relative py-24 border-t border-gray-100 overflow-hidden"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={dotGrid('#00000009')}
        />
        <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center gap-2 text-gray-900 mb-4">
                <Ruler className="h-5 w-5" />
                <span className="text-sm font-mono uppercase tracking-wider text-gray-500">
                  Levelling
                </span>
              </div>
              <h2 className="font-display text-3xl font-medium text-gray-900 tracking-tight">
                Reduced levels, computed as you type
              </h2>
              <p className="mt-4 text-gray-600 leading-relaxed max-w-md">
                Height of Collimation and Rise &amp; Fall, with automatic
                arithmetic checks and closing error, plus cross sections and
                longitudinal profiles for every run.
              </p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <MiniTable
                columns={['Pt', 'BS', 'IS', 'FS', 'RL']}
                rows={levellingSample}
              />
            </motion.div>
          </div>

          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center mt-24">
            <motion.div
              className="order-2 lg:order-1"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5 }}
            >
              <TraversePlot />
            </motion.div>
            <motion.div
              className="order-1 lg:order-2"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div className="flex items-center gap-2 text-gray-900 mb-4">
                <Compass className="h-5 w-5" />
                <span className="text-sm font-mono uppercase tracking-wider text-gray-500">
                  Traverse
                </span>
              </div>
              <h2 className="font-display text-3xl font-medium text-gray-900 tracking-tight">
                Compass or Transit adjustment, applied automatically
              </h2>
              <p className="mt-4 text-gray-600 leading-relaxed max-w-md">
                Open, closed, and loop traverses with angular closure and
                coordinate calculation from known points. No spreadsheet
                required.
              </p>
            </motion.div>
          </div>

          {/* Secondary features — compact, not another card grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-gray-100 mt-24 rounded-xl overflow-hidden">
            {secondaryFeatures.map((f) => (
              <div key={f.title} className="bg-white p-7 flex flex-col gap-3">
                <f.icon className="h-5 w-5 text-gray-400 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-gray-900">{f.title}</h3>
                  <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">
                    {f.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <TickRule />

      {/* Who it's for */}
      <section className="relative py-24 bg-[#faf7f0] border-b border-gray-100 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={dotGrid('#00000010')}
        />
        <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-14">
            <span className="text-sm font-mono uppercase tracking-wider text-gray-500">
              Who it's for
            </span>
            <h2 className="font-display text-3xl font-medium text-gray-900 tracking-tight mt-3">
              Built for anyone doing levelling or traverse work
            </h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-10">
            {audiences.map((a, index) => (
              <motion.div
                key={a.title}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
              >
                <div className="h-1.5 w-1.5 rounded-full bg-yellow-400 mb-3" />
                <h3 className="font-semibold text-gray-900">{a.title}</h3>
                <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">
                  {a.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works — a pipeline, not stacked step cards */}
      <section id="how-it-works" className="py-24 bg-gray-50 border-y border-gray-100">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 mb-10">
            <img
              src="https://images.unsplash.com/photo-1628158088936-68ccaaa400dc?w=200&q=80&fm=jpg&fit=crop"
              alt="Surveying tripod set up in the field"
              className="h-14 w-14 rounded-xl object-cover shadow-sm"
            />
            <h2 className="font-display text-2xl font-medium text-gray-900 tracking-tight">
              How it works
            </h2>
          </div>
          <div className="flex flex-col md:flex-row md:items-stretch gap-4 md:gap-0">
            {pipeline.map((step, index) => (
              <React.Fragment key={step.label}>
                <motion.div
                  className="flex-1 bg-white border border-gray-200 rounded-lg px-5 py-4"
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.4, delay: index * 0.08 }}
                >
                  <p className="text-xs font-mono text-gray-400 mb-1">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <p className="font-medium text-gray-900">{step.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{step.detail}</p>
                </motion.div>
                {index < pipeline.length - 1 && (
                  <div className="hidden md:flex items-center px-2 text-gray-300">
                    <ArrowUpRight className="h-4 w-4 rotate-45" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      <TickRule />

      {/* FAQ — plain list, no accordion cards */}
      <section id="faq" className="py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-[280px_1fr] gap-10">
            <h2 className="font-display text-2xl font-medium text-gray-900 tracking-tight">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-gray-100 max-w-2xl">
              {faqs.map((item, index) => (
                <motion.details
                  key={item.question}
                  className="group py-5"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.3, delay: index * 0.04 }}
                >
                  <summary className="cursor-pointer font-medium text-gray-900 flex justify-between items-center list-none">
                    {item.question}
                    <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0 ml-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm text-gray-600 leading-relaxed pr-8">
                    {item.answer}
                  </p>
                </motion.details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="pb-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative bg-gray-900 rounded-2xl px-8 py-14 md:px-16 md:py-16 flex flex-col md:flex-row items-center justify-between gap-8 overflow-hidden">
            <div
              className="absolute inset-0 pointer-events-none"
              style={dotGrid('#ffffff14')}
            />
            <CornerMarks color="#4b5563" />
            <div className="relative text-center md:text-left">
              <h2 className="font-display text-2xl md:text-3xl font-medium text-white tracking-tight">
                Free to use. No plans to pick.
              </h2>
              <p className="text-gray-400 mt-2">
                Every feature is available the moment you sign up. No card, no tiers.
              </p>
            </div>
            <NavLink to="/register" className="relative flex-shrink-0">
              <Button className="bg-yellow-400 hover:bg-yellow-300 text-black font-medium rounded-lg h-12 px-8 group">
                Get Started Free
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </Button>
            </NavLink>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <span className="text-sm text-gray-500">
            <span className="font-semibold text-gray-900">
              <span className="text-yellow-500">S</span>urveyor
            </span>{' '}
            · © {new Date().getFullYear()}
          </span>
          <nav className="flex items-center gap-6">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-gray-500 hover:text-gray-900 text-sm transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
