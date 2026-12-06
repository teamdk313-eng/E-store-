import React, { useState } from 'react';
import { useStore } from '@/src/context/StoreContext';
import { buildWhatsAppUrl } from '@/src/utils/storeLogic';

type ContactFormState = 'default' | 'loading' | 'success' | 'error';

export function ContactPage() {
  const { settings, submitContactMessage } = useStore();
  const [formState, setFormState] = useState<ContactFormState>('default');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !mobile.trim() || !message.trim()) {
      setFormState('error');
      return;
    }

    setFormState('loading');
    try {
      await submitContactMessage({
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        subject: subject.trim() || 'Store Inquiry',
        message: message.trim(),
      });
      setFormState('success');
      setFullName('');
      setMobile('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setFormState('error');
    }
  };

  return (
    <main className="flex-1 max-w-7xl mx-auto w-full px-gutter-md lg:px-gutter-xl py-gutter-lg lg:py-gutter-xl pb-section flex flex-col gap-gutter-lg lg:gap-gutter-xl">
        {/* Heading */}
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">Contact Us</h1>
          <p className="font-body text-body-md lg:text-body-lg text-on-surface-variant max-w-prose text-pretty">
            Reach out for sizing guidance, order assistance, or Cash on Delivery questions.
          </p>
        </section>

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-start">
          {/* LEFT: Form */}
          <section className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-sm" role="tablist" aria-label="Form feedback states">
              {(
                [
                  { id: 'default', label: 'Default' },
                  { id: 'loading', label: 'Sending' },
                  { id: 'success', label: 'Sent' },
                  { id: 'error', label: 'Error' },
                ] as { id: ContactFormState; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={formState === tab.id}
                  onClick={() => setFormState(tab.id)}
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${
                    formState === tab.id
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {formState === 'success' && (
              <div
                role="status"
                className="p-gutter-md rounded-md bg-teal-cyan-tint text-tertiary flex items-center gap-gutter-sm"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  check_circle
                </span>
                <p className="font-body text-body-md">
                  Your message has been sent. Our store team will get back to you shortly.
                </p>
              </div>
            )}

            {formState === 'error' && (
              <div
                role="alert"
                className="p-gutter-md rounded-md bg-warm-orange-tint text-secondary flex items-center gap-gutter-sm"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  error
                </span>
                <p className="font-body text-body-md">
                  Unable to send message. Please check all required fields (Name, Mobile, and Message) and try again.
                </p>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="bg-surface rounded-md p-gutter-md lg:p-gutter-lg border border-outline-variant/50 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="contact-name" className="font-label text-label-md lg:text-label-lg text-on-surface">
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="contact-phone" className="font-label text-label-md lg:text-label-lg text-on-surface">
                  Mobile Number *
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="contact-email" className="font-label text-label-md lg:text-label-lg text-on-surface">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="contact-subject" className="font-label text-label-md lg:text-label-lg text-on-surface">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Sizing, Order inquiry, or Delivery"
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <label htmlFor="contact-msg" className="font-label text-label-md lg:text-label-lg text-on-surface">
                  Message *
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message..."
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={formState === 'loading'}
                  className="inline-flex items-center justify-center gap-gutter-sm bg-secondary text-on-secondary font-label text-label-lg px-gutter-xl py-gutter-sm rounded-full shadow-md hover:bg-warm-orange disabled:opacity-70"
                >
                  <span>{formState === 'loading' ? 'Sending...' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* RIGHT: 4 Contact Cards */}
          <aside className="lg:col-span-5 grid grid-cols-1 gap-gutter-md">
            <a
              href={buildWhatsAppUrl(
                settings.storeWhatsAppDigits,
                'Assalam-o-Alaikum WinterWear PK! I need support with my order.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-surface-container-low rounded-md p-gutter-md border border-outline-variant/40 flex items-center gap-gutter-md hover:border-whatsapp-green-dark transition-colors"
            >
              <span className="w-12 h-12 rounded-full bg-whatsapp-green-dark text-on-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  chat
                </span>
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-md text-primary">WhatsApp</h2>
                <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                  {settings.storePhone}
                </p>
              </div>
            </a>

            <div className="bg-surface-container-low rounded-md p-gutter-md border border-outline-variant/40 flex items-center gap-gutter-md">
              <span className="w-12 h-12 rounded-full bg-secondary text-on-secondary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  call
                </span>
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-md text-primary">Phone</h2>
                <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                  {settings.storePhone}
                </p>
              </div>
            </div>

            <div className="bg-surface-container-low rounded-md p-gutter-md border border-outline-variant/40 flex items-center gap-gutter-md">
              <span className="w-12 h-12 rounded-full bg-tertiary text-on-tertiary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  mail
                </span>
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-md text-primary">Email</h2>
                <p className="font-body text-body-md text-on-surface-variant">{settings.storeEmail}</p>
              </div>
            </div>

            <div className="bg-surface-container-low rounded-md p-gutter-md border border-outline-variant/40 flex items-center gap-gutter-md">
              <span className="w-12 h-12 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  location_on
                </span>
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-md text-primary">Address</h2>
                <p className="font-body text-body-md text-on-surface-variant">{settings.storeAddress}</p>
              </div>
            </div>
          </aside>
        </div>
    </main>
  );
}
