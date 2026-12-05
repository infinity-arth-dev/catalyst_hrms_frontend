export interface PayrollCycle {
    label: string; // e.g. "Aug 2026"
    startDate: string; // "2026-08-01"
    endDate: string; // "2026-08-31"
    formattedRange: string; // "1 Aug 2026 → 31 Aug 2026"
}

export function generatePayrollCycles(pastMonthsCount: number = 10): PayrollCycle[] {
    const cycles: PayrollCycle[] = [];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed

    // Generate from 1 upcoming month down to pastMonthsCount
    for (let i = -1; i < pastMonthsCount; i++) {
        const cycleStart = new Date(currentYear, currentMonth - i, 1);
        const cycleEnd = new Date(currentYear, currentMonth - i + 1, 0);

        const monthName = cycleStart.toLocaleString('en-US', { month: 'short' });
        const year = cycleStart.getFullYear();
        const label = `${monthName} ${year}`;

        const formatToDateString = (d: Date) => {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };

        const formatReadable = (d: Date) =>
            d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

        cycles.push({
            label,
            startDate: formatToDateString(cycleStart),
            endDate: formatToDateString(cycleEnd),
            formattedRange: `${formatReadable(cycleStart)} → ${formatReadable(cycleEnd)}`
        });
    }

    return cycles;
}