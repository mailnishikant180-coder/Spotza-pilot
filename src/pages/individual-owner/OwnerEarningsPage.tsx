import { useState, type FormEvent } from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Modal,
} from '@/src/components';
import { OWNER_ROUTES } from '@/src/constants/routes';
import { formatCurrency } from '@/src/pages/driver/utils/parkingFilters';

interface PayoutAccountItem {
  id: string;
  accountType: 'bank_account' | 'upi_id';
  holderName: string;
  maskedNumber: string;
  bankName?: string;
  isDefault: boolean;
}

interface PayoutTransactionItem {
  id: string;
  referenceId: string;
  amount: number;
  destination: string;
  requestDate: string;
  completionDate?: string;
  status: 'Sample Settled' | 'Preview Requested';
}

const INITIAL_ACCOUNTS: readonly PayoutAccountItem[] = [
  {
    id: 'acc-1',
    accountType: 'bank_account',
    holderName: 'Sample Host Account',
    maskedNumber: 'HDFC Bank •••• 4589',
    bankName: 'HDFC Bank',
    isDefault: true,
  },
  {
    id: 'acc-2',
    accountType: 'upi_id',
    holderName: 'Sample Host Account',
    maskedNumber: 'samplehost@okaxis',
    isDefault: false,
  },
];

const INITIAL_PAYOUTS: readonly PayoutTransactionItem[] = [
  {
    id: 'pay-101',
    referenceId: 'PO-DEMO-8941',
    amount: 14200,
    destination: 'HDFC Bank •••• 4589',
    requestDate: '2026-12-10',
    completionDate: '2026-12-11',
    status: 'Sample Settled',
  },
  {
    id: 'pay-102',
    referenceId: 'PO-DEMO-7720',
    amount: 9850,
    destination: 'samplehost@okaxis',
    requestDate: '2026-12-01',
    completionDate: '2026-12-02',
    status: 'Sample Settled',
  },
];

export function OwnerEarningsPage() {
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState<PayoutAccountItem[]>(() => [
    ...INITIAL_ACCOUNTS,
  ]);
  const [payouts, setPayouts] = useState<PayoutTransactionItem[]>(() => [
    ...INITIAL_PAYOUTS,
  ]);
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [newAccHolder, setNewAccHolder] = useState('');
  const [newAccNum, setNewAccNum] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('8450');
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Sample financial preview totals (INR)
  const netOwnerEarnings = 35328;
  const availableBalance = 8450;
  const pendingSettlement = 2300;
  const cashCollectedAtFacility = 1800;
  const cashCommissionDue = 144;

  const handleAddAccount = (e: FormEvent) => {
    e.preventDefault();
    if (!newAccHolder.trim() || !newAccNum.trim()) {
      setModalError('Enter both account holder name and a bank account or UPI ID.');
      return;
    }

    const created: PayoutAccountItem = {
      id: `acc-${Date.now()}`,
      accountType: newAccNum.includes('@') ? 'upi_id' : 'bank_account',
      holderName: newAccHolder.trim(),
      maskedNumber: newAccNum.trim(),
      isDefault: accounts.length === 0,
    };

    setAccounts((prev) => [...prev, created]);
    setNewAccHolder('');
    setNewAccNum('');
    setModalError(null);
    setIsAddAccountModalOpen(false);
    setFeedbackMessage(
      'Preview payout destination added to local session state (not persisted to bank/database yet).'
    );
  };

  const handleRequestWithdrawal = () => {
    const amt = Number(withdrawAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setModalError('Enter a valid withdrawal amount greater than 0.');
      return;
    }
    if (amt > availableBalance) {
      setModalError(
        `Withdrawal preview cannot exceed sample balance (${formatCurrency(availableBalance, 'INR')}).`
      );
      return;
    }

    const defaultAcc = accounts.find((a) => a.isDefault) ?? accounts[0];
    const newPayout: PayoutTransactionItem = {
      id: `pay-${Date.now()}`,
      referenceId: `PO-DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
      amount: amt,
      destination: defaultAcc
        ? defaultAcc.maskedNumber
        : 'Default Bank Account',
      requestDate: new Date().toISOString().split('T')[0],
      status: 'Preview Requested',
    };

    setPayouts((prev) => [newPayout, ...prev]);
    setModalError(null);
    setIsWithdrawModalOpen(false);
    setFeedbackMessage(
      `Preview payout entry of ${formatCurrency(amt, 'INR')} recorded locally. Live bank payouts are not active yet.`
    );
  };

  return (
    <Container maxWidth="xl" className="space-y-8 py-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--spotza-border-subtle)] pb-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Parking Owner / Host</Badge>
            <Badge variant="warning" showIcon={false}>
              Sample Ledger Preview
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            My Earnings &amp; Payouts
          </h1>
          <p className="text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
            Preview your gross revenue, provisional commission estimates, payout
            destinations, and cash collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<ArrowUpRight className="h-4 w-4" />}
            onClick={() => {
              setModalError(null);
              setIsWithdrawModalOpen(true);
            }}
          >
            Preview Withdrawal
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(OWNER_ROUTES.DASHBOARD)}
          >
            Back to Dashboard
          </Button>
        </div>
      </header>

      <Alert variant="info" title="Sample Financial Data (Frontend Preview)">
        Balances, payout accounts, and settlement rows shown below are sample
        placeholder figures for UI inspection. Live payout gateways and
        PostgreSQL ledger tables are not active yet.
      </Alert>

      {feedbackMessage && (
        <Alert variant="info" title="Preview Action Recorded">
          {feedbackMessage}
        </Alert>
      )}

      <section aria-label="Earnings overview" className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
          Earnings &amp; Settlement Overview (Sample INR)
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card padding="md" className="border-[var(--spotza-emerald)]/30">
            <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
              Available Payout Balance (Demo)
            </p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
              {formatCurrency(availableBalance, 'INR')}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">
              Sample settled preview
            </p>
          </Card>

          <Card padding="md" className="border-[var(--spotza-border-subtle)]">
            <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
              Net Owner Earnings (Demo)
            </p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
              {formatCurrency(netOwnerEarnings, 'INR')}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--spotza-text-secondary)]">
              Provisional configurable fee sample (8% illustrative)
            </p>
          </Card>

          <Card padding="md" className="border-[var(--spotza-border-subtle)]">
            <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
              Pending Settlements (Demo)
            </p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
              {formatCurrency(pendingSettlement, 'INR')}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--spotza-text-secondary)]">
              Estimated 24–48h clearing window
            </p>
          </Card>

          <Card padding="md" className="border-[var(--spotza-border-subtle)]">
            <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
              Cash Collected at Facility (Demo)
            </p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
              {formatCurrency(cashCollectedAtFacility, 'INR')}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">
              Provisional fee note: {formatCurrency(cashCommissionDue, 'INR')}
            </p>
          </Card>
        </div>
      </section>

      <section aria-label="Payout accounts" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
            Payout Destinations (Preview)
          </h2>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowUpRight className="h-4 w-4" />}
            onClick={() => {
              setModalError(null);
              setIsAddAccountModalOpen(true);
            }}
          >
            Add Bank / UPI Account
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {accounts.map((acc) => (
            <Card
              key={acc.id}
              padding="md"
              className="border-[var(--spotza-border-subtle)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={acc.isDefault ? 'success' : 'default'}
                      showIcon={false}
                    >
                      {acc.isDefault
                        ? 'Default Preview Account'
                        : 'Sample Account'}
                    </Badge>
                    <Badge variant="info" showIcon={false}>
                      {acc.accountType === 'bank_account' ? 'Bank' : 'UPI'}
                    </Badge>
                  </div>
                  <p className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    {acc.holderName}
                  </p>
                  <p className="font-mono text-xs text-[var(--spotza-text-secondary)]">
                    {acc.maskedNumber}
                  </p>
                </div>
                <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--spotza-emerald)]" />
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section aria-label="Payout history" className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
          Payout Transaction Ledger (Sample Data)
        </h2>

        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[var(--spotza-text-primary)]">
              <thead className="border-b border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] font-bold text-[var(--spotza-deep-forest)]">
                <tr>
                  <th className="px-6 py-3.5">Reference ID</th>
                  <th className="px-6 py-3.5">Destination</th>
                  <th className="px-6 py-3.5">Request Date</th>
                  <th className="px-6 py-3.5">Amount</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--spotza-border-subtle)]">
                {payouts.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-[var(--spotza-warm-white)]/50"
                  >
                    <td className="px-6 py-4 font-mono font-bold text-[var(--spotza-deep-forest)]">
                      {p.referenceId}
                    </td>
                    <td className="px-6 py-4 text-[var(--spotza-text-secondary)]">
                      {p.destination}
                    </td>
                    <td className="px-6 py-4 text-[var(--spotza-text-secondary)]">
                      {p.requestDate}
                    </td>
                    <td className="px-6 py-4 font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                      {formatCurrency(p.amount, 'INR')}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        variant={
                          p.status === 'Sample Settled' ? 'success' : 'warning'
                        }
                        showIcon={false}
                      >
                        {p.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <Modal
        isOpen={isAddAccountModalOpen}
        onClose={() => setIsAddAccountModalOpen(false)}
        title="Add Payout Account (Preview)"
        description="Add a sample bank account or UPI VPA in local preview state."
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddAccountModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-payout-account-form"
              variant="primary"
              size="sm"
            >
              Save Preview Account
            </Button>
          </>
        }
      >
        <form
          id="add-payout-account-form"
          onSubmit={handleAddAccount}
          className="space-y-4"
        >
          {modalError && (
            <Alert variant="error" title="Validation Error">
              {modalError}
            </Alert>
          )}
          <div className="space-y-1.5">
            <label
              htmlFor="owner-payout-holder"
              className="block text-xs font-bold text-[var(--spotza-deep-forest)]"
            >
              Account Holder Full Name
            </label>
            <input
              id="owner-payout-holder"
              type="text"
              placeholder="e.g. Alex Mercer"
              value={newAccHolder}
              onChange={(e) => setNewAccHolder(e.target.value)}
              className="w-full rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-medium text-[var(--spotza-text-primary)] focus:border-[var(--spotza-emerald)] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="owner-payout-number"
              className="block text-xs font-bold text-[var(--spotza-deep-forest)]"
            >
              Bank Account Number or UPI ID
            </label>
            <input
              id="owner-payout-number"
              type="text"
              placeholder="e.g. 123456789012 or user@okhdfcbank"
              value={newAccNum}
              onChange={(e) => setNewAccNum(e.target.value)}
              className="w-full rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-medium text-[var(--spotza-text-primary)] focus:border-[var(--spotza-emerald)] focus:outline-none"
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isWithdrawModalOpen}
        onClose={() => setIsWithdrawModalOpen(false)}
        title="Preview Earnings Withdrawal"
        description={`Sample balance: ${formatCurrency(availableBalance, 'INR')}`}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsWithdrawModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleRequestWithdrawal}
            >
              Record Withdrawal Preview
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError && (
            <Alert variant="error" title="Validation Error">
              {modalError}
            </Alert>
          )}
          <div className="space-y-1.5">
            <label
              htmlFor="owner-withdraw-amount"
              className="block text-xs font-bold text-[var(--spotza-deep-forest)]"
            >
              Withdrawal Amount (INR)
            </label>
            <input
              id="owner-withdraw-amount"
              type="number"
              min={1}
              max={availableBalance}
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              className="w-full rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-extrabold tabular-nums text-[var(--spotza-deep-forest)] focus:border-[var(--spotza-emerald)] focus:outline-none"
            />
          </div>
          <p className="text-xs text-[var(--spotza-text-secondary)]">
            Simulates recording a settlement request to (
            {accounts[0]?.maskedNumber}) in local state only.
          </p>
        </div>
      </Modal>
    </Container>
  );
}
