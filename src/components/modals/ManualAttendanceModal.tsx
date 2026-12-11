"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X, Loader2, CalendarCheck } from "lucide-react";
import { employeeService, EmployeeCardTypes } from "@/services/employee.service";
import { attendanceService } from "@/services/attendanceService";

interface ManualAttendanceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const getTodayYMD = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
};

export default function ManualAttendanceModal({
    isOpen,
    onClose,
    onSuccess,
}: ManualAttendanceModalProps) {
    const [employees, setEmployees] = useState<EmployeeCardTypes[]>([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [empSearch, setEmpSearch] = useState("");

    const [employeeId, setEmployeeId] = useState("");
    const [date, setDate] = useState(getTodayYMD);
    const [status, setStatus] = useState("P");
    const [workMode, setWorkMode] = useState("Office");
    const [inTime, setInTime] = useState("09:30");
    const [outTime, setOutTime] = useState("18:30");
    const [remark, setRemark] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!isOpen) return;
        setError("");
        setDate(getTodayYMD());
        setStatus("P");
        setWorkMode("Office");
        setInTime("09:30");
        setOutTime("18:30");
        setRemark("");
        setEmpSearch("");

        let cancelled = false;
        const loadEmployees = async () => {
            setLoadingEmployees(true);
            try {
                const first = await employeeService.getEmployees("", "", "Active", 1, 100);
                let all: EmployeeCardTypes[] = first.data || [];
                const totalPages = first.meta?.totalPages || 1;

                if (totalPages > 1) {
                    const rest = await Promise.all(
                        Array.from({ length: totalPages - 1 }, (_, i) =>
                            employeeService.getEmployees("", "", "Active", i + 2, 100)
                        )
                    );
                    for (const r of rest) {
                        if (r.data) all = all.concat(r.data);
                    }
                }

                if (!cancelled) {
                    setEmployees(all);
                    if (all.length > 0 && !employeeId) {
                        setEmployeeId(all[0]._id);
                    }
                }
            } catch (err: any) {
                if (!cancelled) {
                    setError(err?.response?.data?.message || "Failed to load active employees.");
                }
            } finally {
                if (!cancelled) setLoadingEmployees(false);
            }
        };

        loadEmployees();
        return () => {
            cancelled = true;
        };
    }, [isOpen]);

    const filteredEmployees = useMemo(() => {
        const q = empSearch.trim().toLowerCase();
        if (!q) return employees;
        return employees.filter(
            (e) =>
                e.name?.toLowerCase().includes(q) ||
                e.employeeCode?.toLowerCase().includes(q)
        );
    }, [employees, empSearch]);

    const handleStatusChange = (nextStatus: string) => {
        setStatus(nextStatus);
        if (nextStatus === "Half") {
            setInTime("09:30");
            setOutTime("14:00");
        } else if (nextStatus === "P") {
            setInTime("09:30");
            setOutTime("18:30");
        }
    };

    if (!isOpen) return null;

    const showTimeInputs = status === "P" || status === "Half";

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!employeeId) {
            setError("Please select an employee.");
            return;
        }
        if (!date) {
            setError("Please select a date.");
            return;
        }
        if (showTimeInputs && (!inTime || !outTime)) {
            setError("Please enter both In Time and Out Time.");
            return;
        }
        if (showTimeInputs && outTime <= inTime) {
            setError("Out Time must be after In Time.");
            return;
        }

        setIsSubmitting(true);
        try {
            await attendanceService.markManualAttendance({
                employeeId,
                date,
                status,
                workMode,
                ...(showTimeInputs ? { inTime, outTime } : {}),
                ...(remark.trim() ? { remark: remark.trim() } : {}),
            });
            onSuccess();
            onClose();
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || "Failed to save manual attendance.";
            setError(Array.isArray(msg) ? msg.join(", ") : msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-lg bg-white dark:bg-[#111] border border-gray-200 dark:border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-white/5">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-brand-blue/10 text-brand-blue flex items-center justify-center">
                            <CalendarCheck size={18} />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-gray-900 dark:text-white">
                                Mark Manual Attendance
                            </h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Record or update attendance for a single employee
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {error && (
                        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50 text-xs font-medium text-red-600 dark:text-red-400">
                            {error}
                        </div>
                    )}

                    {/* Employee Filter + Select */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Employee <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={empSearch}
                            onChange={(e) => setEmpSearch(e.target.value)}
                            placeholder="Filter by name or code (e.g. CB00001)..."
                            className="w-full px-3.5 py-2 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                        />
                        <select
                            value={employeeId}
                            onChange={(e) => setEmployeeId(e.target.value)}
                            disabled={loadingEmployees}
                            className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue cursor-pointer"
                            required
                        >
                            {loadingEmployees ? (
                                <option value="">Loading employees...</option>
                            ) : filteredEmployees.length === 0 ? (
                                <option value="">No matching active employees</option>
                            ) : (
                                filteredEmployees.map((emp) => (
                                    <option key={emp._id} value={emp._id}>
                                        {emp.name} ({emp.employeeCode})
                                    </option>
                                ))
                            )}
                        </select>
                    </div>

                    {/* Date & Work Mode */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                Date <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                Work Mode <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={workMode}
                                onChange={(e) => setWorkMode(e.target.value)}
                                className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue cursor-pointer"
                            >
                                <option value="Office">Office</option>
                                <option value="WFH">WFH</option>
                                <option value="Field">Field</option>
                            </select>
                        </div>
                    </div>

                    {/* Status & Times */}
                    <div className={`grid grid-cols-1 ${showTimeInputs ? "sm:grid-cols-3" : ""} gap-4`}>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                Status <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={status}
                                onChange={(e) => handleStatusChange(e.target.value)}
                                className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue cursor-pointer"
                            >
                                <option value="P">Present (P)</option>
                                <option value="Half">Half Day</option>
                                <option value="A">Absent (A)</option>
                                <option value="L">Leave (L)</option>
                                <option value="WO">Week Off (WO)</option>
                                <option value="H">Holiday (H)</option>
                            </select>
                        </div>

                        {showTimeInputs && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                        In Time <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="time"
                                        value={inTime}
                                        onChange={(e) => setInTime(e.target.value)}
                                        className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                                        Out Time <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="time"
                                        value={outTime}
                                        onChange={(e) => setOutTime(e.target.value)}
                                        className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                                        required
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {/* Remark */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                            Remark / Reason
                        </label>
                        <input
                            type="text"
                            value={remark}
                            onChange={(e) => setRemark(e.target.value)}
                            placeholder="e.g. Forgot to punch / Client site visit"
                            className="w-full px-3.5 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                        />
                    </div>

                    {/* Actions */}
                    <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || loadingEmployees}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-blue hover:opacity-95 text-white text-sm font-semibold shadow-md shadow-brand-blue/25 disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
                            {isSubmitting ? "Saving..." : "Save Attendance"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
