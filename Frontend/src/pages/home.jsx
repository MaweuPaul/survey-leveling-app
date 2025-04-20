import React, { useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ArrowRight,
  Check,
  Map,
  Globe,
  Users,
  BarChart3,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import HeroSection from '@/components/hero';
import SurveyorLogo from '@/components/logo';

const LandingPage = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const opacity = useTransform(scrollYProgress, [0, 0.05], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.05], [1, 0.98]);

  // Intersection Observer for animations
  const [ref, setRef] = useState(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!ref) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(ref);
    return () => observer.unobserve(ref);
  }, [ref]);

  // Track scroll position for navbar appearance
  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY;
      setIsScrolled(scrollPosition > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Navigation */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled ? 'bg-white shadow-md py-3' : 'bg-transparent py-5'
        }`}
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-xl font-bold text-gray-900">
                  <span className="text-yellow-500">S</span>urveyor
                </span>
              </div>
              <nav className="hidden md:ml-10 md:flex space-x-8">
                <a
                  href="#features"
                  className="text-gray-700 hover:text-yellow-500 font-medium transition-colors"
                >
                  Features
                </a>
                <a
                  href="#testimonials"
                  className="text-gray-700 hover:text-yellow-500 font-medium transition-colors"
                >
                  Testimonials
                </a>
                <a
                  href="#pricing"
                  className="text-gray-700 hover:text-yellow-500 font-medium transition-colors"
                >
                  Pricing
                </a>
                <a
                  href="#faq"
                  className="text-gray-700 hover:text-yellow-500 font-medium transition-colors"
                >
                  FAQ
                </a>
              </nav>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <NavLink
                to="/login"
                className="text-gray-700 hover:text-yellow-600 font-medium transition-colors"
              >
                Log in
              </NavLink>
              <NavLink to="/register">
                <Button className="bg-yellow-500 hover:bg-yellow-600 text-black font-medium rounded-xl shadow-md shadow-yellow-500/10 hover:shadow-lg hover:shadow-yellow-500/20 transition-all">
                  Sign up free
                </Button>
              </NavLink>
            </div>
            <div className="-mr-2 flex md:hidden">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-yellow-500 hover:bg-gray-100 focus:outline-none transition-colors"
              >
                <span className="sr-only">Open main menu</span>
                {isMenuOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <motion.div
            className="md:hidden bg-white shadow-lg"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="pt-2 pb-3 space-y-1 px-4 sm:px-6">
              <a
                href="#features"
                className="block py-2 px-3 text-gray-700 hover:text-yellow-500 hover:bg-yellow-50 rounded-md font-medium transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Features
              </a>
              <a
                href="#testimonials"
                className="block py-2 px-3 text-gray-700 hover:text-yellow-500 hover:bg-yellow-50 rounded-md font-medium transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Testimonials
              </a>
              <a
                href="#pricing"
                className="block py-2 px-3 text-gray-700 hover:text-yellow-500 hover:bg-yellow-50 rounded-md font-medium transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Pricing
              </a>
              <a
                href="#faq"
                className="block py-2 px-3 text-gray-700 hover:text-yellow-500 hover:bg-yellow-50 rounded-md font-medium transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                FAQ
              </a>
            </div>
            <div className="pt-4 pb-3 border-t border-gray-200 px-4 sm:px-6">
              <div className="flex items-center space-x-3">
                <NavLink
                  to="/login"
                  className="block w-full text-center px-4 py-2 text-gray-700 hover:text-yellow-600 font-medium transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Log in
                </NavLink>
                <NavLink
                  to="/register"
                  className="block w-full"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Button className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-medium rounded-xl">
                    Sign up free
                  </Button>
                </NavLink>
              </div>
            </div>
          </motion.div>
        )}
      </header>

      {/* Empty space to push content below fixed header */}
      <div className="h-20"></div>

      {/* Hero Section */}
      <motion.section style={{ scale }}>
        <HeroSection />
      </motion.section>
      {/* <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320">
        <path
          fill="#FFD700"
          fill-opacity="1"
          d="M0,288L48,256C96,224,192,160,288,128C384,96,480,96,576,96C672,96,768,96,864,122.7C960,149,1056,203,1152,202.7C1248,203,1344,149,1392,122.7L1440,96L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"
        ></path>
      </svg> */}

      {/* Trusted by Section */}
      <section className="py-14 bg-white relative">
        <div className="absolute inset-0 bg-yellow-50 opacity-50 h-1/2 bottom-0"></div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center">
            <motion.h2
              className="text-gray-700 text-sm uppercase tracking-widest font-medium"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.5 }}
            >
              Trusted by survey professionals nationwide
            </motion.h2>
            <div className="mt-10 flex flex-wrap justify-center gap-x-12 gap-y-8">
              {[
                'Acme Surveying',
                'GeoTech Ltd',
                'Precision Mapping',
                'SurveyPro Inc',
                'Landmark Survey',
              ].map((company, index) => (
                <motion.div
                  key={index}
                  className="h-12 flex items-center justify-center"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <div className="bg-white shadow-md rounded-lg px-6 py-3 flex items-center border border-gray-100">
                    <span className="text-gray-800 font-medium">{company}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <motion.span
              className="inline-block bg-yellow-100 text-yellow-800 rounded-full px-3 py-1 text-sm font-medium mb-4"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.5 }}
            >
              Features
            </motion.span>
            <motion.h2
              className="text-3xl md:text-4xl font-bold text-gray-900"
              ref={setRef}
              initial={{ opacity: 0, y: 20 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8 }}
            >
              Powerful features to transform your surveying workflow
            </motion.h2>
            <motion.p
              className="mt-4 text-lg text-gray-600"
              initial={{ opacity: 0, y: 20 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              Everything you need to plan, execute, and deliver high-quality
              land surveys
            </motion.p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: <Map className="h-8 w-8 text-yellow-500" />,
                title: 'Interactive Mapping',
                description:
                  'Create, edit, and visualize survey data on detailed interactive maps with precise GPS coordinates.',
              },
              {
                icon: <Globe className="h-8 w-8 text-yellow-500" />,
                title: 'GIS Integration',
                description:
                  'Seamlessly integrate with GIS systems to enrich your survey data with additional geographic information.',
              },
              {
                icon: <Users className="h-8 w-8 text-yellow-500" />,
                title: 'Team Collaboration',
                description:
                  'Work together with your team in real-time with shared projects, comments, and task assignments.',
              },
              {
                icon: <BarChart3 className="h-8 w-8 text-yellow-500" />,
                title: 'Advanced Reporting',
                description:
                  'Generate professional reports with customizable templates, charts, and data visualization.',
              },
            ].map((feature, index) => (
              <motion.div
                key={index}
                className="bg-white rounded-xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-all hover:-translate-y-1"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
              >
                <div className="bg-yellow-100 p-4 rounded-lg inline-block mb-5">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <motion.span
              className="inline-block bg-yellow-100 text-yellow-800 rounded-full px-3 py-1 text-sm font-medium mb-4"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.5 }}
            >
              Process
            </motion.span>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              How Surveyor Works
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Simple, intuitive workflow that adapts to your surveying process
            </p>
          </div>

          <div className="relative">
            <div className="absolute top-8 left-1/2 transform -translate-x-1/2 w-1 h-full bg-yellow-200 lg:block hidden"></div>

            {[
              {
                step: '01',
                title: 'Plan Your Survey',
                description:
                  'Set up your project, define survey parameters, and assign team members to specific tasks.',
              },
              {
                step: '02',
                title: 'Collect Field Data',
                description:
                  'Use our mobile app to gather measurements, photos, and notes directly in the field.',
              },
              {
                step: '03',
                title: 'Process & Analyze',
                description:
                  'Process your data with our powerful tools to create accurate 3D models and detailed maps.',
              },
              {
                step: '04',
                title: 'Generate Deliverables',
                description:
                  'Create professional reports, CAD files, and other deliverables to share with clients.',
              },
            ].map((item, index) => (
              <div
                key={index}
                className={`flex flex-col ${
                  index % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'
                } items-center mb-20 last:mb-0`}
              >
                <div className="lg:w-1/2 lg:px-16">
                  <motion.div
                    className="bg-yellow-50 rounded-xl p-8 shadow-lg relative border border-yellow-100"
                    initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.5 }}
                    transition={{ duration: 0.5 }}
                  >
                    <div className="bg-yellow-400 text-black text-xl font-bold h-14 w-14 rounded-full flex items-center justify-center absolute -top-7 left-8 shadow-lg">
                      {item.step}
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-4 mt-2">
                      {item.title}
                    </h3>
                    <p className="text-gray-600">{item.description}</p>
                  </motion.div>
                </div>
                <div className="lg:w-1/2 mb-8 lg:mb-0 flex justify-center">
                  <motion.div
                    className="bg-gray-100 rounded-xl h-64 w-full max-w-md flex items-center justify-center shadow-inner"
                    initial={{ opacity: 0, x: index % 2 === 0 ? 50 : -50 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.5 }}
                    transition={{ duration: 0.5 }}
                  >
                    <span className="text-gray-500">
                      [Step {item.step} Illustration]
                    </span>
                  </motion.div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonial Section */}
      <section id="testimonials" className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              What Surveyors Say About Us
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Join thousands of satisfied surveyors who've transformed their
              workflow
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                quote:
                  "Surveyor has completely transformed how our team works. We've cut our project time by 40% and improved accuracy significantly.",
                name: 'Michael Thompson',
                role: 'Senior Surveyor, Thompson & Associates',
              },
              {
                quote:
                  "The seamless collaboration features make it easy to work with my team, even when we're miles apart. Best investment we've made this year.",
                name: 'Sarah Martinez',
                role: 'Survey Manager, GeoTech Solutions',
              },
              {
                quote:
                  'As someone running a small surveying business, Surveyor gives me enterprise-level tools at a price I can afford. Game changer.',
                name: 'David Wilson',
                role: 'Owner, Wilson Land Surveying',
              },
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                className="bg-white rounded-xl p-6 shadow-md"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <div className="mb-4 flex">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className="h-5 w-5 text-yellow-400"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <p className="text-gray-600 mb-6 italic">
                  "{testimonial.quote}"
                </p>
                <div>
                  <p className="font-semibold text-gray-900">
                    {testimonial.name}
                  </p>
                  <p className="text-gray-500 text-sm">{testimonial.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              Simple, Transparent Pricing
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Choose the plan that works best for your surveying needs
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                name: 'Starter',
                price: '$49',
                features: [
                  '3 active projects',
                  '5GB storage',
                  'Basic reporting',
                  'Email support',
                  'Mobile app access',
                ],
              },
              {
                name: 'Professional',
                price: '$99',
                popular: true,
                features: [
                  '15 active projects',
                  '25GB storage',
                  'Advanced reporting',
                  'Priority support',
                  'Team collaboration',
                  'API access',
                ],
              },
              {
                name: 'Enterprise',
                price: '$199',
                features: [
                  'Unlimited projects',
                  '100GB storage',
                  'Custom reporting',
                  '24/7 support',
                  'Advanced collaboration',
                  'Custom integration',
                  'Dedicated account manager',
                ],
              },
            ].map((plan, index) => (
              <motion.div
                key={index}
                className={`bg-white rounded-xl p-8 ${
                  plan.popular
                    ? 'border-2 border-yellow-400 shadow-xl'
                    : 'border border-gray-200 shadow-md'
                } relative`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-yellow-400 text-black px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </div>
                )}
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {plan.name}
                </h3>
                <div className="mb-6">
                  <span className="text-4xl font-bold text-gray-900">
                    {plan.price}
                  </span>
                  <span className="text-gray-500">/month</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center text-gray-600">
                      <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className={`w-full ${
                    plan.popular
                      ? 'bg-yellow-400 hover:bg-yellow-500 text-black'
                      : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                  } font-medium h-12 rounded-xl`}
                >
                  Get Started
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              Frequently Asked Questions
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Got questions? We've got answers
            </p>
          </div>

          <div className="max-w-3xl mx-auto">
            {[
              {
                question: 'How does Surveyor handle large survey datasets?',
                answer:
                  'Surveyor is built on a scalable cloud infrastructure that can handle datasets of any size. Our system automatically optimizes the processing of large point clouds and high-resolution imagery to ensure smooth performance even with the most demanding survey projects.',
              },
              {
                question: 'Can I use Surveyor offline in the field?',
                answer:
                  'Yes, our mobile app has a comprehensive offline mode that allows you to collect data without an internet connection. All data is stored locally on your device and automatically syncs when you reconnect to the internet.',
              },
              {
                question: 'Is my survey data secure?',
                answer:
                  'Absolutely. We use industry-standard encryption for all data at rest and in transit. Your survey data is backed up daily and stored redundantly across multiple secure data centers. We also offer role-based access controls so you can determine exactly who on your team can access specific projects or data.',
              },
              {
                question:
                  'Do you offer custom integrations with other software?',
                answer:
                  'Yes, especially for our Enterprise customers. We provide API access and can develop custom integrations with CAD software, GIS systems, and other surveying or engineering tools your team uses. Contact our sales team to discuss your specific integration needs.',
              },
              {
                question: 'What kind of support do you offer?',
                answer:
                  'We offer tiered support based on your plan. All customers receive email support with a 24-hour response time. Professional plan customers receive priority support with faster response times. Enterprise customers get 24/7 support with a dedicated account manager.',
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                className="mb-4"
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
              >
                <details className="bg-white rounded-xl overflow-hidden shadow-md">
                  <summary className="p-6 cursor-pointer font-medium text-lg text-gray-900 flex justify-between items-center">
                    {item.question}
                    <ChevronDown className="h-5 w-5 text-gray-500" />
                  </summary>
                  <div className="p-6 pt-0 border-t border-gray-100 text-gray-600">
                    <p>{item.answer}</p>
                  </div>
                </details>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-yellow-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="flex flex-col md:flex-row">
              <div className="md:w-1/2 bg-gradient-to-br from-yellow-400 to-yellow-500 p-12 flex items-center justify-center">
                <div className="text-center md:text-left">
                  <h2 className="text-3xl font-bold text-white mb-4">
                    Ready to transform your surveying workflow?
                  </h2>
                  <p className="text-white text-opacity-90 mb-6">
                    Join thousands of surveyors who are saving time and
                    improving accuracy with Surveyor.
                  </p>
                </div>
              </div>
              <div className="md:w-1/2 p-12 flex flex-col justify-center items-center md:items-start">
                <div className="bg-yellow-100 rounded-full px-3 py-1 text-sm font-medium text-yellow-800 mb-6">
                  Limited Time Offer
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-6">
                  Start your free 14-day trial today
                </h3>
                <NavLink to="/register" className="w-full">
                  <Button className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-medium rounded-xl h-12 shadow-lg shadow-yellow-500/20 transition-all hover:shadow-xl hover:shadow-yellow-500/30">
                    Get Started Free
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </NavLink>
                <p className="mt-4 text-sm text-gray-500 text-center md:text-left">
                  No credit card required. Cancel anytime.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-12 mb-12">
            <div className="md:col-span-2">
              <div className="mb-6">
                <span className="text-2xl font-bold text-white">
                  <span className="text-yellow-400">S</span>urveyor
                </span>
              </div>
              <p className="text-gray-400 mb-6 max-w-md">
                Comprehensive digital solution for land surveying professionals.
                Our platform helps you manage projects, calculate surveys, and
                collaborate with your team.
              </p>
              <div className="flex space-x-4">
                {[
                  { icon: 'facebook', url: '#' },
                  { icon: 'twitter', url: '#' },
                  { icon: 'instagram', url: '#' },
                  { icon: 'linkedin', url: '#' },
                ].map((social, index) => (
                  <a
                    key={index}
                    href={social.url}
                    className="bg-gray-800 hover:bg-yellow-500 text-white hover:text-black rounded-full w-10 h-10 flex items-center justify-center transition-colors"
                  >
                    <i className={`fab fa-${social.icon}`}></i>
                  </a>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4 text-yellow-400">
                Product
              </h3>
              <ul className="space-y-3">
                <li>
                  <a
                    href="#features"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Features
                  </a>
                </li>
                <li>
                  <a
                    href="#pricing"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Pricing
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Integrations
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Updates
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Roadmap
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4 text-yellow-400">
                Resources
              </h3>
              <ul className="space-y-3">
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Documentation
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Tutorials
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Blog
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Help Center
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Community
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4 text-yellow-400">
                Company
              </h3>
              <ul className="space-y-3">
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    About Us
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Careers
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Contact
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Partners
                  </a>
                </li>
                <li>
                  <a
                    href="#"
                    className="text-gray-400 hover:text-yellow-400 transition-colors"
                  >
                    Legal
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-500 text-sm mb-4 md:mb-0">
              © {new Date().getFullYear()} Surveyor. All rights reserved.
            </p>
            <div className="flex space-x-6">
              <a
                href="#"
                className="text-gray-500 hover:text-yellow-400 text-sm transition-colors"
              >
                Privacy Policy
              </a>
              <a
                href="#"
                className="text-gray-500 hover:text-yellow-400 text-sm transition-colors"
              >
                Terms of Service
              </a>
              <a
                href="#"
                className="text-gray-500 hover:text-yellow-400 text-sm transition-colors"
              >
                Cookie Policy
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
