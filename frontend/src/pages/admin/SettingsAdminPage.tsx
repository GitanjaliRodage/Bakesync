import { useEffect, useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { settingsService } from '@/services/settingsService';
import type { BusinessSettingsResponse } from '@/types';

interface SettingsForm {
  businessName: string;
  tagline: string;
  aboutText: string;
  address: string;
  contactPhone: string;
  contactEmail: string;
  openingHours: string;
  logoMediaId: string;
  faviconMediaId: string;
  currencyCode: string;
  taxLabel: string;
  taxNumber: string;
  taxRatePercent: string;
  invoiceFooter: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
}

function toForm(settings: BusinessSettingsResponse): SettingsForm {
  return {
    businessName: settings.businessName,
    tagline: settings.tagline ?? '',
    aboutText: settings.aboutText ?? '',
    address: settings.address ?? '',
    contactPhone: settings.contactPhone ?? '',
    contactEmail: settings.contactEmail ?? '',
    openingHours: settings.openingHours ?? '',
    logoMediaId: settings.logoMediaId == null ? '' : String(settings.logoMediaId),
    faviconMediaId: settings.faviconMediaId == null ? '' : String(settings.faviconMediaId),
    currencyCode: settings.currencyCode ?? '',
    taxLabel: settings.taxLabel ?? '',
    taxNumber: settings.taxNumber ?? '',
    taxRatePercent: settings.taxRatePercent == null ? '' : String(settings.taxRatePercent),
    invoiceFooter: settings.invoiceFooter ?? '',
    facebookUrl: settings.facebookUrl ?? '',
    instagramUrl: settings.instagramUrl ?? '',
    youtubeUrl: settings.youtubeUrl ?? '',
  };
}

function trimToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function parseMediaId(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  const id = Number(trimmed);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export default function SettingsAdminPage() {
  const toast = useToast();
  const settings = useApi(() => settingsService.getAdminSettings(), []);
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings.data) {
      setForm(toForm(settings.data));
    }
  }, [settings.data]);

  const update = (field: keyof SettingsForm, value: string) => {
    setForm((current) => (current ? { ...current, [field]: value } : current));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) {
      return;
    }
    const taxRate = form.taxRatePercent.trim() === '' ? null : Number(form.taxRatePercent);
    if (taxRate != null && (!Number.isFinite(taxRate) || taxRate < 0)) {
      toast.error('Enter a valid tax rate.');
      return;
    }
    const logoMediaId = parseMediaId(form.logoMediaId);
    const faviconMediaId = parseMediaId(form.faviconMediaId);
    if ((form.logoMediaId.trim() !== '' && logoMediaId == null) || (form.faviconMediaId.trim() !== '' && faviconMediaId == null)) {
      toast.error('Logo and favicon media IDs must be positive whole numbers.');
      return;
    }
    setSaving(true);
    try {
      await settingsService.updateSettings({
        businessName: form.businessName.trim(),
        tagline: trimToNull(form.tagline),
        aboutText: trimToNull(form.aboutText),
        address: trimToNull(form.address),
        contactPhone: trimToNull(form.contactPhone),
        contactEmail: trimToNull(form.contactEmail),
        openingHours: trimToNull(form.openingHours),
        logoMediaId,
        faviconMediaId,
        currencyCode: trimToNull(form.currencyCode),
        taxLabel: trimToNull(form.taxLabel),
        taxNumber: trimToNull(form.taxNumber),
        taxRatePercent: taxRate,
        invoiceFooter: trimToNull(form.invoiceFooter),
        facebookUrl: trimToNull(form.facebookUrl),
        instagramUrl: trimToNull(form.instagramUrl),
        youtubeUrl: trimToNull(form.youtubeUrl),
      });
      toast.success('Settings saved.');
      settings.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  if (settings.loading) {
    return (
      <>
        <PageHeader title="Business settings" description="Storefront identity, contact details and invoicing." />
        <LoadingState label="Loading settings" />
      </>
    );
  }

  if (settings.error) {
    return (
      <>
        <PageHeader title="Business settings" description="Storefront identity, contact details and invoicing." />
        <ErrorState message={settings.error} onRetry={settings.reload} />
      </>
    );
  }

  if (!form) {
    return (
      <>
        <PageHeader title="Business settings" description="Storefront identity, contact details and invoicing." />
        <LoadingState label="Preparing settings" />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Business settings" description="Storefront identity, contact details and invoicing." />
      <form className="admin-form" onSubmit={submit}>
        <section className="admin-panel">
          <h2>Identity</h2>
          <div className="admin-form">
            <TextInput
              label="Business name"
              required
              value={form.businessName}
              onChange={(event) => update('businessName', event.target.value)}
            />
            <TextInput
              label="Tagline"
              value={form.tagline}
              onChange={(event) => update('tagline', event.target.value)}
            />
            <TextArea
              label="About text"
              value={form.aboutText}
              onChange={(event) => update('aboutText', event.target.value)}
            />
            <TextInput
              label="Opening hours"
              value={form.openingHours}
              onChange={(event) => update('openingHours', event.target.value)}
            />
            <div className="admin-grid-2">
              <TextInput
                label="Logo media ID"
                type="number"
                min="1"
                step="1"
                hint="Media library ID used for the storefront logo."
                value={form.logoMediaId}
                onChange={(event) => update('logoMediaId', event.target.value)}
              />
              <TextInput
                label="Favicon media ID"
                type="number"
                min="1"
                step="1"
                hint="Media library ID used for the browser tab icon."
                value={form.faviconMediaId}
                onChange={(event) => update('faviconMediaId', event.target.value)}
              />
            </div>
          </div>
        </section>
        <section className="admin-panel">
          <h2>Contact</h2>
          <div className="admin-form">
            <TextArea
              label="Address"
              value={form.address}
              onChange={(event) => update('address', event.target.value)}
            />
            <div className="admin-grid-2">
              <TextInput
                label="Contact phone"
                value={form.contactPhone}
                onChange={(event) => update('contactPhone', event.target.value)}
              />
              <TextInput
                label="Contact email"
                type="email"
                value={form.contactEmail}
                onChange={(event) => update('contactEmail', event.target.value)}
              />
            </div>
            <div className="admin-grid-3">
              <TextInput
                label="Facebook URL"
                type="url"
                value={form.facebookUrl}
                onChange={(event) => update('facebookUrl', event.target.value)}
              />
              <TextInput
                label="Instagram URL"
                type="url"
                value={form.instagramUrl}
                onChange={(event) => update('instagramUrl', event.target.value)}
              />
              <TextInput
                label="YouTube URL"
                type="url"
                value={form.youtubeUrl}
                onChange={(event) => update('youtubeUrl', event.target.value)}
              />
            </div>
          </div>
        </section>
        <section className="admin-panel">
          <h2>Billing &amp; tax</h2>
          <div className="admin-form">
            <div className="admin-grid-3">
              <TextInput
                label="Currency code"
                hint="Three-letter ISO code, e.g. USD."
                maxLength={3}
                value={form.currencyCode}
                onChange={(event) => update('currencyCode', event.target.value)}
              />
              <TextInput
                label="Tax label"
                value={form.taxLabel}
                onChange={(event) => update('taxLabel', event.target.value)}
              />
              <TextInput
                label="Tax number"
                value={form.taxNumber}
                onChange={(event) => update('taxNumber', event.target.value)}
              />
            </div>
            <TextInput
              label="Tax rate (%)"
              type="number"
              min="0"
              step="0.01"
              value={form.taxRatePercent}
              onChange={(event) => update('taxRatePercent', event.target.value)}
            />
            <TextArea
              label="Invoice footer"
              value={form.invoiceFooter}
              onChange={(event) => update('invoiceFooter', event.target.value)}
            />
          </div>
        </section>
        <div className="admin-actions">
          <Button type="submit" loading={saving}>Save settings</Button>
          <Button variant="ghost" onClick={() => settings.reload()} disabled={saving}>Reset changes</Button>
        </div>
      </form>
    </>
  );
}
