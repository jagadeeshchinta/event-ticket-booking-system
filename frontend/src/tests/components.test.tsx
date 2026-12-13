import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { EventCard } from '../components/EventCard';
import { BookingModal } from '../components/BookingModal';
import { FilterBar } from '../components/FilterBar';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { ToastProvider } from '../context/ToastContext';
import { api } from '../api/client';
import type { BookingItem, EventItem } from '../types';

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  return {
    id: 'evt-1',
    eventCode: 'CON-2026-01',
    name: 'Midnight Resonance',
    venue: 'Starlight Arena',
    category: 'concert',
    dateTime: future,
    ticketPrice: 80,
    seatsAvailable: 25,
    description: 'Live electronic symphony',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('EventHorizon Frontend Components', () => {
  it('enables Book button for upcoming available events and invokes onBook', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();
    const event = makeEvent();

    render(<EventCard event={event} onBook={onBook} />);

    const bookBtn = screen.getByRole('button', { name: /book/i });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables Book button when event is sold out or already started', () => {
    const soldOut = makeEvent({ seatsAvailable: 0 });
    const past = makeEvent({ dateTime: new Date(Date.now() - 86400000).toISOString() });

    const { rerender } = render(<EventCard event={soldOut} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();

    rerender(<EventCard event={past} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });

  it('computes live total in BookingModal and submits chosen ticket count', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    const event = makeEvent({ ticketPrice: 50, seatsAvailable: 10 });

    render(<BookingModal event={event} onClose={onClose} onConfirm={onConfirm} />);

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));

    expect(screen.getByRole('button', { name: /confirm booking \(\$150\)/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(onConfirm).toHaveBeenCalledWith('evt-1', 3);
  });

  it('updates filters and triggers reset in FilterBar', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onReset = vi.fn();

    render(
      <FilterBar
        filters={{ q: 'jazz', category: 'concert' }}
        onChange={onChange}
        onReset={onReset}
      />,
    );

    await user.click(screen.getByRole('button', { name: /sports/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ category: 'sports' }));

    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(onReset).toHaveBeenCalled();
  });

  it('renders bookings in MyBookingsPage and allows cancelling confirmed upcoming passes', async () => {
    const user = userEvent.setup();
    const future = new Date(Date.now() + 5 * 86400000).toISOString();

    const mockBookings: BookingItem[] = [
      {
        id: 'bk-1',
        userId: 'u-1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: 160,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        cancelledAt: null,
        event: {
          id: 'evt-1',
          eventCode: 'CON-1',
          name: 'Aurora Live',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: future,
          ticketPrice: 80,
          seatsAvailable: 18,
        },
      },
    ];

    vi.spyOn(api.bookings, 'myBookings').mockResolvedValue({ bookings: mockBookings });
    vi.spyOn(api.bookings, 'cancel').mockResolvedValue({
      booking: { ...mockBookings[0], status: 'cancelled', cancelledAt: new Date().toISOString() },
      event: makeEvent({ seatsAvailable: 20 }),
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <MyBookingsPage />
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Aurora Live')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    await user.click(screen.getByRole('button', { name: /confirm cancel/i }));

    expect(await screen.findByText(/cancellation completed/i)).toBeInTheDocument();
  });
});
