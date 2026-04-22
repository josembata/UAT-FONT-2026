import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SettlementWorkflowModal, type SettlementWorkflowAction } from './trade_orders';
import type { TradeSettlement } from '../../../hooks/transactions/useTradeOrders';

type SettlementSubmitHandler = React.ComponentProps<typeof SettlementWorkflowModal>['onSubmit'];

describe('SettlementWorkflowModal', () => {
  it('renders settlement context and stepper for instruction updates', () => {
    renderModal('update');

    expect(screen.getByText('Settlement Operations')).toBeInTheDocument();
    expect(screen.getByText('Update Settlement Instruction')).toBeInTheDocument();
    expect(screen.getByText('TRD_SETL-00021')).toBeInTheDocument();
    expect(screen.getByText('DEAL_TKT-00112')).toBeInTheDocument();
    expect(screen.getByText('Prepare')).toBeInTheDocument();
    expect(screen.getByText('Reconcile')).toBeInTheDocument();
    expect(screen.getByDisplayValue('North Broker')).toBeInTheDocument();
  });

  it('validates required update fields before submission', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderModal('update', {
      onSubmit,
      settlement: sampleSettlement({ counterpartyName: null }),
    });

    const counterpartyInput = screen.getByLabelText('Counterparty *');
    await user.clear(counterpartyInput);
    await user.click(screen.getByRole('button', { name: 'Apply Action' }));

    expect(screen.getByText('Counterparty is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits confirmation payload when custodian confirmation is completed', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const settlement = sampleSettlement();
    renderModal('confirm', { onSubmit, settlement });

    await user.clear(screen.getByLabelText('Confirmation Reference *'));
    await user.type(screen.getByLabelText('Confirmation Reference *'), 'CONF-9988');
    await user.type(screen.getByLabelText('Operator Comment'), 'Custodian confirmed on SWIFT');
    await user.click(screen.getByRole('button', { name: 'Apply Action' }));

    expect(onSubmit).toHaveBeenCalledWith(
      'confirm',
      settlement,
      expect.objectContaining({
        confirmationReference: 'CONF-9988',
        comment: 'Custodian confirmed on SWIFT',
      }),
    );
  });
});

function renderModal(
  action: SettlementWorkflowAction,
  options?: {
    settlement?: TradeSettlement;
    onSubmit?: SettlementSubmitHandler;
  },
) {
  const settlement = options?.settlement ?? sampleSettlement();
  const onSubmit: SettlementSubmitHandler = options?.onSubmit ?? vi.fn<SettlementSubmitHandler>().mockResolvedValue(undefined);
  const onClose = vi.fn();

  render(
    <SettlementWorkflowModal
      open
      action={action}
      settlement={settlement}
      onClose={onClose}
      onSubmit={onSubmit}
    />,
  );

  return { settlement, onSubmit, onClose };
}

function sampleSettlement(overrides?: Partial<TradeSettlement>): TradeSettlement {
  return {
    id: 21,
    settlementReference: 'TRD_SETL-00021',
    counterpartyName: 'North Broker',
    counterpartyAccount: 'NB-7781',
    counterpartyContact: 'ops@north-broker.test',
    custodianName: 'Harbor Custody',
    custodianAccount: 'HC-0091',
    settlementInstructionReference: 'SI-0021',
    instructionStatus: 'ISSUED',
    confirmationStatus: 'PENDING',
    settlementStatus: 'INSTRUCTED',
    expectedSettlementDate: '2026-04-24',
    actualSettlementDate: null,
    settlementAmount: 18500.25,
    notes: 'Route through custody ops desk',
    failReason: null,
    failResolutionNote: null,
    execution: {
      id: 112,
      dealTicketNumber: 'DEAL_TKT-00112',
      settlementDate: '2026-04-24',
      tradeOrder: { id: 9, orderReference: 'TRADE_ORD-00009' },
    },
    ...overrides,
  };
}