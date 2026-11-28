import { useState, type ChangeEvent, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import FormField from '@/components/forms/FormField';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import SectionHeading from '@/components/common/SectionHeading';
import StatusBadge from '@/components/common/StatusBadge';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import { getErrorMessage } from '@/services/api';
import { bookingService } from '@/services/bookingService';
import { orderService } from '@/services/orderService';
import { paymentService } from '@/services/paymentService';
import type { BookingResponse } from '@/types';
import { formatDate, formatMoney, formatTime } from '@/utils/format';

interface BookingForm {
  flavour: string;
  weightLabel: string;
  shapeDesign: string;
  theme: string;
  customMessage: string;
  pickupDate: string;
  pickupTime: string;
  specialInstructions: string;
}

type FieldName = 'flavour' | 'weightLabel' | 'shapeDesign' | 'pickupDate' | 'pickupTime';

const EMPTY_FORM: BookingForm = {
  flavour: '',
  weightLabel: '',
  shapeDesign: '',
  theme: '',
  customMessage: '',
  pickupDate: '',
  pickupTime: '',
  specialInstructions: '',
};

function ReferenceImage({ mediaId }: { mediaId: number }) {
  const referenceUrl = useMediaUrl(mediaId);
  if (!referenceUrl) {
    return null;
  }
  return <img className="cart-item-media" src={referenceUrl} alt="Custom cake reference" />;
}

export default function CustomCakesPage() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState<BookingForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referenceMediaId, setReferenceMediaId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [acceptingBookingId, setAcceptingBookingId] = useState<number | null>(null);

  const bookings = useApi<BookingResponse[]>(
    () => (isAuthenticated ? bookingService.listMine() : Promise.resolve([])),
    [isAuthenticated],
  );

  const updateField = (field: keyof BookingForm, value: string): void => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0] ?? null;
    if (file && !file.type.startsWith('image/')) {
      toast.error('Please choose an image file for your reference.');
      event.target.value = '';
      return;
    }
    setReferenceFile(file);
    setReferenceMediaId(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const nextErrors: Partial<Record<FieldName, string>> = {};
    if (!form.flavour.trim()) nextErrors.flavour = 'Flavour is required.';
    if (!form.weightLabel.trim()) nextErrors.weightLabel = 'Weight is required.';
    if (!form.shapeDesign.trim()) nextErrors.shapeDesign = 'Shape and design are required.';
    if (!form.pickupDate) nextErrors.pickupDate = 'Pickup date is required.';
    if (form.pickupDate && form.pickupDate < new Date().toISOString().slice(0, 10)) {
      nextErrors.pickupDate = 'Choose a date that is not in the past.';
    }
    if (!form.pickupTime) nextErrors.pickupTime = 'Pickup time is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please check the highlighted fields.');
      return;
    }

    setSubmitting(true);
    let mediaId = referenceMediaId;
    if (referenceFile) {
      try {
        const media = await bookingService.uploadReferenceImage(referenceFile);
        mediaId = media.id;
        setReferenceMediaId(media.id);
        toast.success('Reference image uploaded.');
      } catch (error) {
        toast.error(`Reference image could not be uploaded: ${getErrorMessage(error)}. Please try again or remove the file.`);
        setSubmitting(false);
        return;
      }
    }

    try {
      await bookingService.create({
        flavour: form.flavour.trim(),
        weightLabel: form.weightLabel.trim(),
        shapeDesign: form.shapeDesign.trim(),
        theme: form.theme.trim() || null,
        referenceMediaId: mediaId,
        customMessage: form.customMessage.trim() || null,
        pickupDate: form.pickupDate,
        pickupTime: form.pickupTime,
        specialInstructions: form.specialInstructions.trim() || null,
      });
      toast.success('Your custom cake request has been submitted.');
      setForm(EMPTY_FORM);
      setReferenceFile(null);
      setReferenceMediaId(null);
      bookings.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptQuote = async (booking: BookingResponse): Promise<void> => {
    setAcceptingBookingId(booking.id);
    try {
      const order = await orderService.checkout({
        items: null,
        bookingId: booking.id,
        pickupDate: booking.pickupDate,
        pickupTime: booking.pickupTime,
        notes: booking.specialInstructions,
      });
      const session = await paymentService.createCheckoutSession(order.id);
      if (session.checkoutUrl) {
        window.location.assign(session.checkoutUrl);
        return;
      }
      toast.success(`Quote accepted. Order ${order.orderNumber} has been placed.`);
      bookings.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setAcceptingBookingId(null);
    }
  };

  return (
    <div className="container">
      <PageHeader
        title="Custom cakes"
        eyebrow="Made to order"
        description="Tell us what you have in mind and the bakery will prepare a quote. Custom cake bookings are for pickup only, with no delivery option."
      />

      {!isAuthenticated ? (
        <EmptyState
          title="Sign in to book a custom cake"
          description="Custom cake requests are available to signed-in customers."
          to="/login"
          actionLabel="Sign in"
        />
      ) : (
        <>
          <form className="form-card" onSubmit={handleSubmit}>
            <h2>Your cake details</h2>
            <div className="form-grid-2">
              <FormField label="Flavour" required error={errors.flavour}>
                <TextInput value={form.flavour} onChange={(event) => updateField('flavour', event.target.value)} placeholder="e.g. vanilla berry" />
              </FormField>
              <FormField label="Weight" required error={errors.weightLabel}>
                <TextInput value={form.weightLabel} onChange={(event) => updateField('weightLabel', event.target.value)} placeholder="e.g. 2 kg" />
              </FormField>
              <FormField label="Shape and design" required error={errors.shapeDesign}>
                <TextInput value={form.shapeDesign} onChange={(event) => updateField('shapeDesign', event.target.value)} />
              </FormField>
              <FormField label="Theme">
                <TextInput value={form.theme} onChange={(event) => updateField('theme', event.target.value)} />
              </FormField>
              <FormField label="Pickup date" required error={errors.pickupDate}>
                <TextInput type="date" value={form.pickupDate} onChange={(event) => updateField('pickupDate', event.target.value)} />
              </FormField>
              <FormField label="Pickup time" required error={errors.pickupTime}>
                <TextInput type="time" value={form.pickupTime} onChange={(event) => updateField('pickupTime', event.target.value)} />
              </FormField>
            </div>
            <FormField label="Reference image" hint="Optional. Choose an image of the design you have in mind.">
              <TextInput type="file" accept="image/*" onChange={handleFileChange} />
            </FormField>
            {referenceFile ? <p className="muted">Selected file: {referenceFile.name}</p> : null}
            <FormField label="Message on the cake">
              <TextArea value={form.customMessage} onChange={(event) => updateField('customMessage', event.target.value)} rows={2} />
            </FormField>
            <FormField label="Special instructions">
              <TextArea value={form.specialInstructions} onChange={(event) => updateField('specialInstructions', event.target.value)} rows={3} />
            </FormField>
            <div className="form-actions">
              <Button type="submit" variant="gold" loading={submitting}>Submit request</Button>
            </div>
          </form>

          <section className="section">
            <SectionHeading title="Your custom cake requests" eyebrow="Bookings" />
            {bookings.loading ? <LoadingState label="Loading your bookings" /> : null}
            {bookings.error ? <ErrorState message={bookings.error} onRetry={bookings.reload} /> : null}
            {bookings.data && bookings.data.length === 0 ? (
              <EmptyState compact title="No requests yet" description="Your custom cake requests will appear here." />
            ) : null}
            {bookings.data && bookings.data.length > 0 ? (
              <div className="card-grid">
                {bookings.data.map((booking) => (
                  <article className="order-card" key={booking.id}>
                    <div className="order-card-head">
                      <div>
                        <p className="order-card-label">Request #{booking.id}</p>
                        <h3>{booking.shapeDesign}</h3>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                    {booking.referenceMediaId != null ? <ReferenceImage mediaId={booking.referenceMediaId} /> : null}
                    <div className="order-card-meta">
                      <span>{booking.flavour}</span>
                      <span>{booking.weightLabel}</span>
                      {booking.theme ? <span>{booking.theme}</span> : null}
                      <span>Pickup {formatDate(booking.pickupDate)} at {formatTime(booking.pickupTime)}</span>
                    </div>
                    {booking.customMessage ? <p className="order-card-items">{booking.customMessage}</p> : null}
                    {booking.specialInstructions ? <p className="muted">{booking.specialInstructions}</p> : null}
                    {booking.quotedPrice !== null ? <p className="product-price">{formatMoney(booking.quotedPrice)}</p> : null}
                    {booking.adminNotes ? <p className="muted">{booking.adminNotes}</p> : null}
                    {booking.status === 'APPROVED' && booking.quotedPrice !== null && booking.quotedPrice > 0 ? (
                      <div className="form-actions">
                        <Button
                          type="button"
                          variant="gold"
                          loading={acceptingBookingId === booking.id}
                          onClick={() => void handleAcceptQuote(booking)}
                        >
                          Accept quote &amp; pay
                        </Button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
