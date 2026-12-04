"use client";

import React, { useState, useMemo } from "react";
import {
  Activity,
  Users,
  CheckCircle2,
  TrendingUp,
  Download,
  RefreshCw,
  Calendar,
  Search,
  ChevronDown,
  Tag,
  UserCheck,
  X,
  FileSpreadsheet,
  Layers,
} from "lucide-react";
import { ButtonLogItem, ButtonItem } from "@/lib/db";

interface ReportsDashboardProps {
  logs: ButtonLogItem[];
  buttons: ButtonItem[];
  isLoading: boolean;
  onRefresh: () => void;
}

type DatePreset = "all" | "today" | "7d" | "30d" | "custom";

export default function ReportsDashboard({
  logs,
  buttons,
  isLoading,
  onRefresh,
}: ReportsDashboardProps) {
  const [datePreset, setDatePreset] = useState<DatePreset>("30d");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedButtonId, setSelectedButtonId] = useState("all");
  const [selectedUserEmail, setSelectedUserEmail] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeLogContacts, setActiveLogContacts] = useState<ButtonLogItem | null>(null);

  const uniqueUsers = useMemo(() => {
    const map = new Map<string, string>();
    logs.forEach((l) => {
      const email = l.user_email || "unknown";
      if (!map.has(email)) {
        map.set(email, l.user_name || email);
      }
    });
    return Array.from(map.entries()).map(([email, name]) => ({ email, name }));
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return logs.filter((log) => {
      const logDate = new Date(log.created_at);

      if (datePreset === "today" && logDate < todayStart) return false;
      if (datePreset === "7d") {
        const d = new Date(now);
        d.setDate(d.getDate() - 7);
        if (logDate < d) return false;
      }
      if (datePreset === "30d") {
        const d = new Date(now);
        d.setDate(d.getDate() - 30);
        if (logDate < d) return false;
      }
      if (datePreset === "custom") {
        if (startDate) {
          const s = new Date(startDate + "T00:00:00");
          if (logDate < s) return false;
        }
        if (endDate) {
          const e = new Date(endDate + "T23:59:59");
          if (logDate > e) return false;
        }
      }

      if (selectedButtonId !== "all" && log.button_id !== selectedButtonId) {
        return false;
      }

      const logEmail = log.user_email || "unknown";
      if (selectedUserEmail !== "all" && logEmail !== selectedUserEmail) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inButton = (log.button_name || "").toLowerCase().includes(q);
        const inUser =
          (log.user_name || "").toLowerCase().includes(q) ||
          (log.user_email || "").toLowerCase().includes(q);
        const inDetail = (log.action_detail || "").toLowerCase().includes(q);
        const inTags = (log.applied_tags || []).some((t) =>
          t.toLowerCase().includes(q)
        );
        const inContacts = (log.contacts || []).some(
          (c) =>
            c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)
        );
        if (!inButton && !inUser && !inDetail && !inTags && !inContacts) {
          return false;
        }
      }

      return true;
    });
  }, [
    logs,
    datePreset,
    startDate,
    endDate,
    selectedButtonId,
    selectedUserEmail,
    searchQuery,
  ]);

  // Summary metrics
  const totalSubmissions = filteredLogs.length;
  const totalContactsProcessed = filteredLogs.reduce(
    (sum, l) => sum + (l.success_count || 0),
    0
  );
  const activeUsersCount = new Set(
    filteredLogs.map((l) => l.user_email || "unknown")
  ).size;

  const buttonStats = useMemo(() => {
    const map = new Map<
      string,
      { name: string; location: string; runs: number; contacts: number }
    >();
    filteredLogs.forEach((l) => {
      const key = l.button_id;
      const prev = map.get(key) || {
        name: l.button_name || "Unknown Button",
        location: l.location_name || "",
        runs: 0,
        contacts: 0,
      };
      prev.runs += 1;
      prev.contacts += l.success_count || 0;
      map.set(key, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.runs - a.runs);
  }, [filteredLogs]);

  const userStats = useMemo(() => {
    const map = new Map<
      string,
      { name: string; email: string; runs: number; contacts: number }
    >();
    filteredLogs.forEach((l) => {
      const email = l.user_email || "unknown";
      const prev = map.get(email) || {
        name: l.user_name || email,
        email,
        runs: 0,
        contacts: 0,
      };
      prev.runs += 1;
      prev.contacts += l.success_count || 0;
      map.set(email, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.runs - a.runs);
  }, [filteredLogs]);

  const topButtonName = buttonStats.length > 0 ? buttonStats[0].name : "—";

  const exportCsv = () => {
    const headers = [
      "Date",
      "Time",
      "Button",
      "Subaccount",
      "User Name",
      "User Email",
      "Applied Tags",
      "Action Detail",
      "Success Count",
      "Fail Count",
      "Source",
      "Contacts",
    ];

    const escapeCsv = (val: unknown) => {
      const str = String(val ?? "").replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = filteredLogs.map((l) => {
      const d = new Date(l.created_at);
      const contactList = (l.contacts || [])
        .map((c) => `${c.name} (${c.id})`)
        .join("; ");
      const tagsList = (l.applied_tags || []).join(", ");

      return [
        d.toLocaleDateString(),
        d.toLocaleTimeString(),
        l.button_name || "",
        l.location_name || "",
        l.user_name || "",
        l.user_email || "unknown",
        tagsList,
        l.action_detail || "",
        l.success_count ?? 0,
        l.fail_count ?? 0,
        l.source_page || "",
        contactList,
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csvContent = [headers.map(escapeCsv).join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `button-activity-report-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Activity &amp; Usage Reports
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track button submissions, applied tags, opportunity creations, and affected contacts across your team.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Button Submissions
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {totalSubmissions}
            </p>
            <p className="text-xs text-slate-500 mt-1">Completed actions</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Contacts Processed
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {totalContactsProcessed}
            </p>
            <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Successfully updated
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Active Team Users
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {activeUsersCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">In selected range</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Most Used Button
            </p>
            <p className="text-lg font-bold text-slate-900 mt-1 truncate" title={topButtonName}>
              {topButtonName}
            </p>
            <p className="text-xs text-slate-500 mt-1">Highest activity</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100/80 flex items-center justify-center text-slate-600 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Per-Button & Per-User Breakdown */}
      {filteredLogs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* By Button */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              Usage by Button
            </h3>
            <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1">
              {buttonStats.map((stat, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0"
                >
                  <div>
                    <span className="font-semibold text-slate-800">{stat.name}</span>
                    {stat.location && (
                      <span className="text-slate-400 ml-2">({stat.location})</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500">
                      <strong className="text-slate-900">{stat.runs}</strong>{" "}
                      {stat.runs === 1 ? "run" : "runs"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium border border-emerald-200">
                      {stat.contacts} contacts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* By User */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              Usage by Team Member
            </h3>
            <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1">
              {userStats.map((stat, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-semibold text-slate-800 truncate">
                      {stat.name}
                    </div>
                    {stat.name !== stat.email && (
                      <div className="text-[11px] text-slate-400 truncate">
                        {stat.email}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-slate-500">
                      <strong className="text-slate-900">{stat.runs}</strong>{" "}
                      {stat.runs === 1 ? "run" : "runs"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium border border-indigo-200">
                      {stat.contacts} contacts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by contact name, tag, user, or detail..."
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 focus:bg-white transition-all text-slate-800"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Date Preset */}
            <div className="relative">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg pl-3 pr-8 py-1.5 text-xs font-medium text-slate-700 shadow-2xs cursor-pointer">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={datePreset}
                  onChange={(e) => setDatePreset(e.target.value as DatePreset)}
                  className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer appearance-none"
                >
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="all">All Time</option>
                  <option value="custom">Custom Range</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Button Filter */}
            <div className="relative">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg pl-3 pr-8 py-1.5 text-xs font-medium text-slate-700 shadow-2xs cursor-pointer">
                <span className="text-slate-500">Button:</span>
                <select
                  value={selectedButtonId}
                  onChange={(e) => setSelectedButtonId(e.target.value)}
                  className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer appearance-none"
                >
                  <option value="all">All Buttons</option>
                  {buttons.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* User Filter */}
            <div className="relative">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg pl-3 pr-8 py-1.5 text-xs font-medium text-slate-700 shadow-2xs cursor-pointer">
                <span className="text-slate-500">User:</span>
                <select
                  value={selectedUserEmail}
                  onChange={(e) => setSelectedUserEmail(e.target.value)}
                  className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer appearance-none max-w-44 truncate"
                >
                  <option value="all">All Users</option>
                  {uniqueUsers.map((u) => (
                    <option key={u.email} value={u.email}>
                      {u.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Custom Date Inputs */}
        {datePreset === "custom" && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>
        )}
      </div>

      {/* Activity Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-900 text-sm">
              Execution History
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              ({filteredLogs.length} {filteredLogs.length === 1 ? "entry" : "entries"})
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="py-20 text-center text-sm text-slate-400">
            Loading activity logs...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="py-20 px-6 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center mb-4">
              <FileSpreadsheet className="w-6 h-6 stroke-[1.75]" />
            </div>
            <h4 className="text-base font-semibold text-slate-900">
              No activity recorded yet
            </h4>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              {logs.length === 0
                ? "Once the button scripts start sending submissions, every tag application and opportunity creation will appear here."
                : "No activity matches your selected date range or filters."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-semibold text-slate-500 border-b border-slate-200/80 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-6">Date &amp; Time</th>
                  <th className="py-3 px-6">Button</th>
                  <th className="py-3 px-6">User</th>
                  <th className="py-3 px-6">Applied Tags / Action Detail</th>
                  <th className="py-3 px-6">Contacts</th>
                  <th className="py-3 px-6">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => {
                  const dt = new Date(log.created_at);
                  const contactsArr = Array.isArray(log.contacts) ? log.contacts : [];
                  const tagsArr = Array.isArray(log.applied_tags) ? log.applied_tags : [];

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-800">
                          {dt.toLocaleDateString()}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <div className="text-xs font-semibold text-slate-900">
                          {log.button_name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {log.location_name}
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <div className="text-xs font-medium text-slate-800">
                          {log.user_name || log.user_email || "Unknown"}
                        </div>
                        {log.user_name && log.user_email && (
                          <div className="text-[11px] text-slate-400">
                            {log.user_email}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-6 max-w-xs">
                        {tagsArr.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-1">
                            {tagsArr.map((t, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/80"
                              >
                                <Tag className="w-2.5 h-2.5" />
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                        {log.action_detail && (
                          <p className="text-xs text-slate-600 line-clamp-2">
                            {log.action_detail}
                          </p>
                        )}
                        {!tagsArr.length && !log.action_detail && (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-4 px-6">
                        <button
                          type="button"
                          onClick={() => setActiveLogContacts(log)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          <span>
                            {log.success_count}{" "}
                            {log.success_count === 1 ? "contact" : "contacts"}
                          </span>
                        </button>
                        {log.fail_count > 0 && (
                          <span className="ml-1.5 text-[11px] font-medium text-red-600">
                            ({log.fail_count} failed)
                          </span>
                        )}
                        {contactsArr.length > 0 && (
                          <div className="text-[11px] text-slate-400 mt-1 truncate max-w-48">
                            {contactsArr.map((c) => c.name).join(", ")}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-6 whitespace-nowrap">
                        {log.source_page ? (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                            {log.source_page === "smart_list"
                              ? "Smart List"
                              : log.source_page === "contact_detail"
                              ? "Contact Detail"
                              : log.source_page}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Contacts List Modal */}
      {activeLogContacts && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Processed Contacts ({activeLogContacts.success_count})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeLogContacts.button_name} &bull;{" "}
                  {new Date(activeLogContacts.created_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLogContacts(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[65vh] overflow-y-auto space-y-2">
              {Array.isArray(activeLogContacts.contacts) &&
              activeLogContacts.contacts.length > 0 ? (
                activeLogContacts.contacts.map((c, idx) => (
                  <div
                    key={`${c.id}-${idx}`}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs"
                  >
                    <span className="font-semibold text-slate-800">{c.name}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {c.id}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-4">
                  No contact details recorded for this entry.
                </p>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-100 flex justify-end bg-slate-50/50">
              <button
                type="button"
                onClick={() => setActiveLogContacts(null)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
