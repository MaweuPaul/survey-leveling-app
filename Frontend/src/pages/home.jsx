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
} from 'lucide-react';

const LandingPage = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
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

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Navigation */}
      <header className="bg-white sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-xl font-bold text-gray-800">
                  <span className="text-yellow-500">S</span>urveyor
                </span>
              </div>
              <nav className="hidden md:ml-10 md:flex space-x-8">
                <a
                  href="#features"
                  className="text-gray-600 hover:text-gray-900"
                >
                  Features
                </a>
                <a
                  href="#testimonials"
                  className="text-gray-600 hover:text-gray-900"
                >
                  Testimonials
                </a>
                <a
                  href="#pricing"
                  className="text-gray-600 hover:text-gray-900"
                >
                  Pricing
                </a>
                <a href="#faq" className="text-gray-600 hover:text-gray-900">
                  FAQ
                </a>
              </nav>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <NavLink
                to="/login"
                className="text-gray-600 hover:text-gray-900"
              >
                Log in
              </NavLink>
              <NavLink to="/register">
                <Button className="bg-yellow-400 hover:bg-yellow-500 text-black font-medium rounded-xl">
                  Sign up free
                </Button>
              </NavLink>
            </div>
            <div className="-mr-2 flex md:hidden">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none"
              >
                <span className="sr-only">Open main menu</span>
                <svg
                  className="h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d={
                      isMenuOpen
                        ? 'M6 18L18 6M6 6l12 12'
                        : 'M4 6h16M4 12h16M4 18h16'
                    }
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="pt-2 pb-3 space-y-1 px-4 sm:px-6">
              <a
                href="#features"
                className="block py-2 text-gray-600 hover:text-gray-900"
              >
                Features
              </a>
              <a
                href="#testimonials"
                className="block py-2 text-gray-600 hover:text-gray-900"
              >
                Testimonials
              </a>
              <a
                href="#pricing"
                className="block py-2 text-gray-600 hover:text-gray-900"
              >
                Pricing
              </a>
              <a
                href="#faq"
                className="block py-2 text-gray-600 hover:text-gray-900"
              >
                FAQ
              </a>
            </div>
            <div className="pt-4 pb-3 border-t border-gray-200">
              <div className="flex items-center px-4 sm:px-6">
                <NavLink
                  to="/login"
                  className="block w-full text-center px-4 py-2 text-gray-600 hover:text-gray-900"
                >
                  Log in
                </NavLink>
                <NavLink to="/register" className="block w-full">
                  <Button className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-medium rounded-xl">
                    Sign up free
                  </Button>
                </NavLink>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <motion.section
        className="relative overflow-hidden bg-gradient-to-br from-yellow-50 to-yellow-100 pt-10 pb-20"
        style={{ opacity, scale }}
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center">
            <div className="lg:w-1/2 lg:pr-12 mb-10 lg:mb-0">
              <motion.h1
                className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
              >
                Surveying Made <span className="text-yellow-500">Simple</span>
              </motion.h1>
              <motion.p
                className="mt-6 text-lg md:text-xl text-gray-600 max-w-2xl"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                Complete digital solution for land surveying professionals.
                Streamline your workflow, collaborate with your team, and
                deliver precise results faster than ever.
              </motion.p>
              <motion.div
                className="mt-8 flex flex-col sm:flex-row gap-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
              >
                <NavLink to="/register">
                  <Button className="w-full sm:w-auto bg-yellow-400 hover:bg-yellow-500 text-black font-medium text-lg rounded-xl h-14 px-8">
                    Get Started Free
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </NavLink>
                <Button
                  variant="outline"
                  className="w-full sm:w-auto text-gray-700 border-gray-300 hover:bg-gray-50 font-medium text-lg rounded-xl h-14 px-8"
                >
                  Watch Demo
                </Button>
              </motion.div>
              <motion.div
                className="mt-8 flex items-center gap-2 text-sm text-gray-500"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.6 }}
              >
                <Check className="h-5 w-5 text-green-500" />
                <span>No credit card required</span>
                <span className="mx-2">•</span>
                <Check className="h-5 w-5 text-green-500" />
                <span>Free 14-day trial</span>
                <span className="mx-2">•</span>
                <Check className="h-5 w-5 text-green-500" />
                <span>Cancel anytime</span>
              </motion.div>
            </div>
            <div className="lg:w-1/2 relative">
              <motion.div
                className="relative z-10 rounded-xl overflow-hidden shadow-2xl"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                <img
                  src="/images/surveyor-dashboard.jpg"
                  alt="Surveyor Dashboard"
                  className="w-full"
                />
                <div className="absolute top-0 left-0 right-0 bottom-0 bg-black/5"></div>
              </motion.div>
              <motion.div
                className="absolute -top-8 -right-8 w-32 h-32 bg-yellow-400 rounded-full"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.6, delay: 0.4 }}
              />
              <motion.div
                className="absolute -bottom-6 -left-6 w-24 h-24 bg-yellow-300 rounded-full"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              />
            </div>
          </div>
        </div>
        <div className="absolute top-1/2 left-10 transform -translate-y-1/2 w-64 h-64 bg-yellow-300 rounded-full filter blur-3xl opacity-20"></div>
        <div className="absolute bottom-10 right-10 w-48 h-48 bg-yellow-400 rounded-full filter blur-3xl opacity-20"></div>
      </motion.section>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320">
        <path
          fill="#ffd700"
          fill-opacity="1"
          d="M0,288L48,256C96,224,192,160,288,128C384,96,480,96,576,96C672,96,768,96,864,122.7C960,149,1056,203,1152,202.7C1248,203,1344,149,1392,122.7L1440,96L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"
        ></path>
      </svg>

      {/* Trusted by Section */}
      <section className="py-10 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-gray-500 text-sm uppercase tracking-wider font-medium">
              Trusted by surveyors nationwide
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-x-12 gap-y-8">
              {[
                'Company 1',
                'Company 2',
                'Company 3',
                'Company 4',
                'Company 5',
              ].map((company, index) => (
                <div
                  key={index}
                  className="h-8 w-32 bg-gray-200 rounded flex items-center justify-center"
                >
                  <span className="text-gray-500 font-medium">{company}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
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
                className="bg-white rounded-xl p-6 shadow-md"
                initial={{ opacity: 0, y: 20 }}
                animate={isVisible ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
              >
                <div className="bg-yellow-100 p-3 rounded-lg inline-block mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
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
                } items-center mb-16 last:mb-0`}
              >
                <div className="lg:w-1/2 lg:px-16">
                  <motion.div
                    className="bg-yellow-50 rounded-xl p-8 shadow-md relative"
                    initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.5 }}
                    transition={{ duration: 0.5 }}
                  >
                    <div className="bg-yellow-400 text-black text-xl font-bold h-12 w-12 rounded-full flex items-center justify-center absolute -top-6 left-8">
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
                    className="bg-gray-200 rounded-xl h-64 w-full max-w-md flex items-center justify-center"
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
      <section className="py-16 bg-yellow-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="flex flex-col md:flex-row">
              <div className="md:w-1/2 bg-yellow-400 p-12 flex items-center justify-center">
                <div className="text-center md:text-left">
                  <h2 className="text-3xl font-bold text-black mb-4">
                    Ready to transform your surveying workflow?
                  </h2>
                  <p className="text-black opacity-80 mb-6">
                    Join thousands of surveyors who are saving time and
                    improving accuracy with Surveyor.
                  </p>
                </div>
              </div>
              <div className="md:w-1/2 p-12 flex flex-col justify-center items-center md:items-start">
                <h3 className="text-xl font-semibold text-gray-900 mb-6">
                  Start your free 14-day trial today
                </h3>
                <NavLink to="/register" className="w-full">
                  <Button className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-medium rounded-xl h-12">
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
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">Product</h3>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#features"
                    className="text-gray-400 hover:text-white"
                  >
                    Features
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="text-gray-400 hover:text-white">
                    Pricing
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Integrations
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Updates
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Roadmap
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Resources</h3>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Documentation
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Tutorials
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Blog
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Help Center
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Community
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Company</h3>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    About Us
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Careers
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Contact
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Partners
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Press
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Legal</h3>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Privacy
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Terms
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Security
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    GDPR
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white">
                    Compliance
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-800 flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center mb-4 md:mb-0">
              <span className="text-xl font-bold">
                <span className="text-yellow-500">S</span>urveyor
              </span>
              <span className="text-gray-400 ml-4 text-sm">
                © {new Date().getFullYear()} Surveyor Inc. All rights reserved.
              </span>
            </div>

            <div className="flex space-x-6">
              <a href="#" className="text-gray-400 hover:text-white">
                <span className="sr-only">Facebook</span>
                <svg
                  className="h-6 w-6"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    fillRule="evenodd"
                    d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"
                    clipRule="evenodd"
                  />
                </svg>
              </a>
              <a href="#" className="text-gray-400 hover:text-white">
                <span className="sr-only">Twitter</span>
                <svg
                  className="h-6 w-6"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" />
                </svg>
              </a>
              <a href="#" className="text-gray-400 hover:text-white">
                <span className="sr-only">LinkedIn</span>
                <svg
                  className="h-6 w-6"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
              </a>
              <a href="#" className="text-gray-400 hover:text-white">
                <span className="sr-only">YouTube</span>
                <svg
                  className="h-6 w-6"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    fillRule="evenodd"
                    d="M19.812 5.418c.861.23 1.538.907 1.768 1.768C21.998 8.746 22 12 22 12s0 3.255-.418 4.814a2.504 2.504 0 0 1-1.768 1.768c-1.56.419-7.814.419-7.814.419s-6.255 0-7.814-.419a2.505 2.505 0 0 1-1.768-1.768C2 15.255 2 12 2 12s0-3.255.417-4.814a2.507 2.507 0 0 1 1.768-1.768C5.744 5 11.998 5 11.998 5s6.255 0 7.814.418ZM15.194 12 10 15V9l5.194 3Z"
                    clipRule="evenodd"
                  />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
