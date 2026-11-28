import { useEffect, useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import FormField from '@/components/forms/FormField';
import PageHeader from '@/components/common/PageHeader';
import TextInput from '@/components/forms/TextInput';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage } from '@/services/api';
import { authService } from '@/services/authService';

type FieldName = 'fullName' | 'addressLine1' | 'city' | 'state' | 'postalCode' | 'country';

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [addressLine1, setAddressLine1] = useState(user?.addressLine1 ?? '');
  const [addressLine2, setAddressLine2] = useState(user?.addressLine2 ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [state, setState] = useState(user?.state ?? '');
  const [postalCode, setPostalCode] = useState(user?.postalCode ?? '');
  const [country, setCountry] = useState(user?.country ?? '');
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [saving, setSaving] = useState(false);

  const hasAddress = [addressLine1, addressLine2, city, state, postalCode, country]
    .some((value) => value.trim().length > 0);

  useEffect(() => {
    setFullName(user?.fullName ?? '');
    setPhone(user?.phone ?? '');
    setAddressLine1(user?.addressLine1 ?? '');
    setAddressLine2(user?.addressLine2 ?? '');
    setCity(user?.city ?? '');
    setState(user?.state ?? '');
    setPostalCode(user?.postalCode ?? '');
    setCountry(user?.country ?? '');
  }, [user]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const nextErrors: Partial<Record<FieldName, string>> = {};
    if (!fullName.trim()) {
      nextErrors.fullName = 'Full name is required.';
    }
    if (hasAddress) {
      if (!addressLine1.trim()) nextErrors.addressLine1 = 'Address line 1 is required.';
      if (!city.trim()) nextErrors.city = 'City is required.';
      if (!state.trim()) nextErrors.state = 'State is required.';
      if (!postalCode.trim()) nextErrors.postalCode = 'Postal code is required.';
      if (!country.trim()) nextErrors.country = 'Country is required.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please check the highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      await authService.updateMe({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        addressLine1: addressLine1.trim() || null,
        addressLine2: addressLine2.trim() || null,
        city: city.trim() || null,
        state: state.trim() || null,
        postalCode: postalCode.trim() || null,
        country: country.trim() || null,
      });
      await refresh();
      toast.success('Your profile has been updated');
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container">
      <PageHeader
        title="Profile"
        eyebrow="Your account"
        description="Keep your contact details up to date."
      />
      <form className="form-card" onSubmit={handleSubmit}>
        <h2>Account details</h2>
        <FormField label="Email">
          <TextInput value={user?.email ?? ''} disabled readOnly />
        </FormField>
        <FormField label="Full name" required error={errors.fullName}>
          <TextInput autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} />
        </FormField>
        <FormField label="Phone">
          <TextInput type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
        </FormField>
        <h2>Pickup address</h2>
        <FormField label="Address line 1" required={hasAddress} error={errors.addressLine1}>
          <TextInput autoComplete="address-line1" value={addressLine1} onChange={(event) => setAddressLine1(event.target.value)} />
        </FormField>
        <FormField label="Address line 2">
          <TextInput autoComplete="address-line2" value={addressLine2} onChange={(event) => setAddressLine2(event.target.value)} />
        </FormField>
        <div className="form-grid-2">
          <FormField label="City" required={hasAddress} error={errors.city}>
            <TextInput autoComplete="address-level2" value={city} onChange={(event) => setCity(event.target.value)} />
          </FormField>
          <FormField label="State" required={hasAddress} error={errors.state}>
            <TextInput autoComplete="address-level1" value={state} onChange={(event) => setState(event.target.value)} />
          </FormField>
        </div>
        <div className="form-grid-2">
          <FormField label="Postal code" required={hasAddress} error={errors.postalCode}>
            <TextInput autoComplete="postal-code" value={postalCode} onChange={(event) => setPostalCode(event.target.value)} />
          </FormField>
          <FormField label="Country" required={hasAddress} error={errors.country}>
            <TextInput autoComplete="country-name" value={country} onChange={(event) => setCountry(event.target.value)} />
          </FormField>
        </div>
        <div className="form-actions">
          <Button type="submit" variant="gold" loading={saving}>Save changes</Button>
        </div>
      </form>
    </div>
  );
}
