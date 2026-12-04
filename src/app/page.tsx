"use client";

import React, { useState, useEffect, useTransition } from "react";
import {
  Layers,
  Plus,
  Search,
  Building2,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
  FolderOpen,
  Trash2,
  X,
  MapPin,
  ExternalLink,
  Check,
  AlertCircle,
  Zap,
  Globe,
  Copy,
  Pencil,
  ChevronDown,
  BarChart3,
} from "lucide-react";
import {
  fetchCatalogData,
  fetchButtonLogsAction,
  createButtonAction,
  updateButtonAction,
  updateButtonStatusAction,
  deleteButtonAction,
} from "@/lib/actions";
import { LocationItem, ButtonItem, ButtonLogItem } from "@/lib/db";
import ReportsDashboard from "@/components/ReportsDashboard";

interface Toast {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

export default function Home() {
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [buttons, setButtons] = useState<ButtonItem[]>([]);
  const [logs, setLogs] = useState<ButtonLogItem[]>([]);
  const [activeTab, setActiveTab] = useState<"catalog" | "reports">("catalog");
  const [isLoading, setIsLoading] = useState(true);
  const [isLogsLoading, setIsLogsLoading] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocationId, setSelectedLocationId] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeButtonSpec, setActiveButtonSpec] = useState<ButtonItem | null>(null);
  const [buttonToDelete, setButtonToDelete] = useState<ButtonItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form state - Create
  const [locationMode, setLocationMode] = useState<"existing" | "new">("existing");
  const [createFormData, setCreateFormData] = useState({
    location_id: "",
    new_location_name: "",
    name: "",
    functionality: "",
    target_url: "",
    status: "active",
  });

  // Form state - Edit
  const [editFormData, setEditFormData] = useState({
    id: "",
    location_id: "",
    name: "",
    functionality: "",
    target_url: "",
    status: "active",
  });

  // Toast notifications
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const loadData = async () => {
    setIsLoading(true);
    const res = await fetchCatalogData();
    if (res.success) {
      setLocations(res.locations);
      setButtons(res.buttons);

      if (res.locations.length > 0) {
        setCreateFormData((prev) => ({
          ...prev,
          location_id: prev.location_id || res.locations[0].id,
        }));
        setLocationMode("existing");
      } else {
        setLocationMode("new");
      }
    } else {
      showToast(res.error || "Failed to load catalog data", "error");
    }
    setIsLoading(false);
  };

  const loadLogs = async () => {
    setIsLogsLoading(true);
    const res = await fetchButtonLogsAction();
    if (res.success) {
      setLogs(res.logs);
    } else {
      showToast(res.error || "Failed to load activity reports", "error");
    }
    setIsLogsLoading(false);
  };

  useEffect(() => {
    loadData();
    loadLogs();
  }, []);

  // Filtered buttons
  const filteredButtons = buttons.filter((btn) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      btn.name.toLowerCase().includes(q) ||
      btn.functionality.toLowerCase().includes(q) ||
      (btn.location_name && btn.location_name.toLowerCase().includes(q));

    const matchesLocation =
      selectedLocationId === "all" || btn.location_id === selectedLocationId;

    const matchesStatus =
      selectedStatus === "all" || btn.status === selectedStatus;

    return matchesSearch && matchesLocation && matchesStatus;
  });

  // Metrics
  const activeCount = buttons.filter((b) => b.status === "active").length;
  const testingCount = buttons.filter((b) => b.status === "testing").length;

  // Handlers - Create
  const handleCreateButton = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!createFormData.name.trim()) {
      showToast("Please enter a button name", "error");
      return;
    }

    if (!createFormData.functionality.trim()) {
      showToast("Please explain the button's functionality", "error");
      return;
    }

    if (locationMode === "new" && !createFormData.new_location_name.trim()) {
      showToast("Please enter a subaccount name", "error");
      return;
    }

    if (locationMode === "existing" && !createFormData.location_id) {
      showToast("Please choose a location", "error");
      return;
    }

    startTransition(async () => {
      const res = await createButtonAction({
        location_id: locationMode === "existing" ? createFormData.location_id : undefined,
        new_location_name: locationMode === "new" ? createFormData.new_location_name : undefined,
        name: createFormData.name,
        functionality: createFormData.functionality,
        target_url: createFormData.target_url,
        status: createFormData.status,
      });

      if (res.success) {
        showToast("Button added to catalog successfully", "success");
        setIsCreateModalOpen(false);
        setCreateFormData({
          location_id: locations[0]?.id || "",
          new_location_name: "",
          name: "",
          functionality: "",
          target_url: "",
          status: "active",
        });
        await loadData();
      } else {
        showToast(res.error || "Failed to add button", "error");
      }
    });
  };

  // Handlers - Edit
  const handleOpenEdit = (btn: ButtonItem) => {
    setEditFormData({
      id: btn.id,
      location_id: btn.location_id,
      name: btn.name,
      functionality: btn.functionality,
      target_url: btn.target_url || "",
      status: btn.status,
    });
    setIsEditModalOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editFormData.name.trim()) {
      showToast("Please enter a button name", "error");
      return;
    }

    if (!editFormData.functionality.trim()) {
      showToast("Please explain the button's functionality", "error");
      return;
    }

    startTransition(async () => {
      const res = await updateButtonAction(editFormData.id, {
        location_id: editFormData.location_id,
        name: editFormData.name,
        functionality: editFormData.functionality,
        target_url: editFormData.target_url,
        status: editFormData.status,
      });

      if (res.success) {
        showToast("Button updated successfully", "success");
        setIsEditModalOpen(false);

        // Update active spec drawer if open
        if (activeButtonSpec?.id === editFormData.id) {
          const matchingLoc = locations.find((l) => l.id === editFormData.location_id);
          setActiveButtonSpec((prev) =>
            prev
              ? {
                  ...prev,
                  name: editFormData.name,
                  functionality: editFormData.functionality,
                  target_url: editFormData.target_url || null,
                  status: editFormData.status as any,
                  location_id: editFormData.location_id,
                  location_name: matchingLoc ? matchingLoc.name : prev.location_name,
                }
              : null
          );
        }

        await loadData();
      } else {
        showToast(res.error || "Failed to update button", "error");
      }
    });
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    startTransition(async () => {
      const res = await updateButtonStatusAction(id, newStatus);
      if (res.success) {
        showToast(`Status changed to ${newStatus}`, "info");
        if (activeButtonSpec?.id === id) {
          setActiveButtonSpec((prev) => (prev ? { ...prev, status: newStatus as any } : null));
        }
        await loadData();
      } else {
        showToast("Failed to update status", "error");
      }
    });
  };

  const confirmDelete = async () => {
    if (!buttonToDelete) return;
    startTransition(async () => {
      const res = await deleteButtonAction(buttonToDelete.id);
      if (res.success) {
        showToast("Button removed from catalog", "info");
        if (activeButtonSpec?.id === buttonToDelete.id) setActiveButtonSpec(null);
        setButtonToDelete(null);
        await loadData();
      } else {
        showToast("Failed to remove button", "error");
      }
    });
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans">
      {/* Toast Notification Stack */}
      <div className="fixed top-5 right-5 z-60 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-xl shadow-lg border text-xs font-medium animate-in slide-in-from-top-2 duration-150 ${
              t.type === "success"
                ? "bg-slate-900 text-white border-slate-800"
                : t.type === "error"
                ? "bg-red-600 text-white border-red-700"
                : "bg-white text-slate-800 border-slate-200"
            }`}
          >
            {t.type === "success" && <Check className="w-3.5 h-3.5 text-emerald-400" />}
            {t.type === "error" && <AlertCircle className="w-3.5 h-3.5 text-red-200" />}
            {t.type === "info" && <Zap className="w-3.5 h-3.5 text-indigo-500" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* Header */}
      <header className="border-b border-slate-200/80 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-xs">
              <Layers className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-semibold text-slate-900 text-sm tracking-tight">
                  Button Catalog
                </h1>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  Subaccount Directory
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Centralized Custom Button Coordinator
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* View Switcher */}
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setActiveTab("catalog")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "catalog"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Catalog</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("reports");
                  loadLogs();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "reports"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Reports &amp; Activity</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (locations.length === 0) setLocationMode("new");
                setIsCreateModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Button</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-6">
        {activeTab === "reports" ? (
          <ReportsDashboard
            logs={logs}
            buttons={buttons}
            isLoading={isLogsLoading}
            onRefresh={loadLogs}
          />
        ) : (
          <>
            {/* Title */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Button Directory
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Review custom buttons across client subaccounts, inspect their functionality, and jump directly to their target pages.
            </p>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Total Subaccounts
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {locations.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Active client locations</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100/80 flex items-center justify-center text-slate-600">
              <Building2 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Live in Production
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{activeCount}</p>
              <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Active in GHL
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Zap className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                In Testing / QA
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{testingCount}</p>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-amber-500" />
                Under verification
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Total Buttons
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {buttons.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Across all subaccounts</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Layers className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by button name, functionality, or subaccount..."
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 focus:bg-white transition-all text-slate-800"
            />
          </div>

          <div className="flex items-center gap-2.5">
            {/* Pretty Subaccount Filter Dropdown */}
            <div className="relative">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg pl-3 pr-8 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors cursor-pointer">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-500">Subaccount:</span>
                <select
                  value={selectedLocationId}
                  onChange={(e) => setSelectedLocationId(e.target.value)}
                  className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer appearance-none pl-1"
                >
                  <option value="all">All Subaccounts ({locations.length})</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Pretty Status Filter Dropdown */}
            <div className="relative">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg pl-3 pr-8 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors cursor-pointer">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-500">Status:</span>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer appearance-none pl-1"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active (Production)</option>
                  <option value="testing">Testing (QA)</option>
                  <option value="paused">Paused</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Directory Section */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-slate-900 text-sm">
                Configured Custom Buttons
              </h3>
              <span className="text-xs text-slate-400 font-mono">
                ({filteredButtons.length} of {buttons.length})
              </span>
            </div>
          </div>

          {isLoading ? (
            <div className="py-20 text-center text-sm text-slate-400">
              Loading catalog...
            </div>
          ) : filteredButtons.length === 0 ? (
            /* Clean Empty State */
            <div className="py-20 px-6 text-center max-w-md mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center mb-4">
                <FolderOpen className="w-6 h-6 stroke-[1.75]" />
              </div>
              <h4 className="text-base font-semibold text-slate-900">
                No buttons in catalog
              </h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                {buttons.length === 0
                  ? "Feed your initial button and subaccount to get started. You can add more buttons anytime."
                  : "No buttons match your active search or filter selection."}
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Button</span>
                </button>
              </div>
            </div>
          ) : (
            /* Data Table */
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/70 text-xs font-semibold text-slate-500 border-b border-slate-200/80 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-6">Button Name</th>
                    <th className="py-3 px-6">Subaccount</th>
                    <th className="py-3 px-6">Overall Functionality</th>
                    <th className="py-3 px-6">Target Page Link</th>
                    <th className="py-3 px-6">Status</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredButtons.map((btn) => (
                    <tr
                      key={btn.id}
                      className="hover:bg-slate-50/60 transition-colors group cursor-pointer"
                      onClick={() => setActiveButtonSpec(btn)}
                    >
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors cursor-pointer">
                          {btn.name}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-medium text-slate-800 text-xs flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {btn.location_name}
                        </div>
                      </td>
                      <td className="py-4 px-6 max-w-md">
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {btn.functionality}
                        </p>
                      </td>
                      <td className="py-4 px-6">
                        {btn.target_url ? (
                          <a
                            href={btn.target_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors cursor-pointer"
                            title={btn.target_url}
                          >
                            <Globe className="w-3 h-3" />
                            <span>Open Page</span>
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={btn.status}
                            onChange={(e) => handleStatusChange(btn.id, e.target.value)}
                            className={`appearance-none text-xs font-medium pl-2.5 pr-6 py-1 rounded-full border cursor-pointer ${
                              btn.status === "active"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : btn.status === "testing"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            <option value="active">Active</option>
                            <option value="testing">Testing</option>
                            <option value="paused">Paused</option>
                          </select>
                          <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div
                          className="flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(btn)}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                            title="Edit Button"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveButtonSpec(btn)}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                            title="View Details"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setButtonToDelete(btn)}
                            className="p-1.5 rounded-md hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                            title="Delete Button"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
          </>
        )}
      </main>

      {/* Button Specification Drawer */}
      {activeButtonSpec && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-end">
          <div className="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col border-l border-slate-200 overflow-hidden animate-in slide-in-from-right duration-200">
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
              <div>
                <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  {activeButtonSpec.location_name}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {activeButtonSpec.name}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenEdit(activeButtonSpec)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 text-slate-600" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveButtonSpec(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Status */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 font-medium">Operating Status:</span>
                <div className="relative">
                  <select
                    value={activeButtonSpec.status}
                    onChange={(e) => handleStatusChange(activeButtonSpec.id, e.target.value)}
                    className="appearance-none text-xs font-semibold pl-3 pr-8 py-1.5 rounded-md border border-slate-200 bg-white hover:border-slate-300 cursor-pointer shadow-2xs focus:outline-hidden"
                  >
                    <option value="active">Active (Production)</option>
                    <option value="testing">Testing (QA)</option>
                    <option value="paused">Paused</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Functionality */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Overall Functionality
                </label>
                <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {activeButtonSpec.functionality}
                </div>
              </div>

              {/* Target Page Link */}
              {activeButtonSpec.target_url && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Target Page Link
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(activeButtonSpec.target_url!, "spec-url")
                      }
                      className="text-[11px] text-indigo-600 hover:underline cursor-pointer flex items-center gap-1"
                    >
                      {copiedId === "spec-url" ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-xs font-mono text-slate-700 truncate">
                      {activeButtonSpec.target_url}
                    </span>
                    <a
                      href={activeButtonSpec.target_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                    >
                      <span>Visit</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}

              {/* Delete Button */}
              <div className="pt-6 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Remove from Catalog
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Permanently delete this button record.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setButtonToDelete(activeButtonSpec)}
                  className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition-colors cursor-pointer"
                >
                  Delete Button
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Responsive Add Button Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Add Button to Catalog
                </h3>
                <p className="text-xs text-slate-500">
                  Assign to a subaccount and define its functionality.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateButton} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto pr-2">
              {/* 1. Subaccount / Location */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Subaccount / Location *
                  </label>
                  {locations.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setLocationMode(locationMode === "existing" ? "new" : "existing")
                      }
                      className="text-[11px] text-indigo-600 hover:underline cursor-pointer"
                    >
                      {locationMode === "existing"
                        ? "+ Add New Location"
                        : "Select Existing"}
                    </button>
                  )}
                </div>

                {locationMode === "existing" && locations.length > 0 ? (
                  <div className="relative">
                    <select
                      value={createFormData.location_id}
                      onChange={(e) =>
                        setCreateFormData((prev) => ({ ...prev, location_id: e.target.value }))
                      }
                      className="w-full text-xs font-medium pl-3 pr-9 py-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 cursor-pointer appearance-none shadow-2xs"
                      required
                    >
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                ) : (
                  <input
                    type="text"
                    placeholder="Subaccount Name (e.g. Apex MedSpa)"
                    value={createFormData.new_location_name}
                    onChange={(e) =>
                      setCreateFormData((prev) => ({ ...prev, new_location_name: e.target.value }))
                    }
                    className="w-full text-xs font-medium p-2.5 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 shadow-2xs"
                    required
                  />
                )}
              </div>

              {/* 2. Button Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Button Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Instant SMS Broadcast"
                  value={createFormData.name}
                  onChange={(e) =>
                    setCreateFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full text-xs font-medium p-2.5 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 shadow-2xs"
                  required
                />
              </div>

              {/* 3. Overall Functionality */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Overall Functionality (What does it do?) *
                </label>
                <textarea
                  placeholder="Describe what happens when the button is clicked..."
                  rows={3}
                  value={createFormData.functionality}
                  onChange={(e) =>
                    setCreateFormData((prev) => ({ ...prev, functionality: e.target.value }))
                  }
                  className="w-full text-xs font-medium p-2.5 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 resize-none shadow-2xs"
                  required
                />
              </div>

              {/* 4. Target Page Link (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Page Link (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://app.kairosautomation.com/v2/location/..."
                  value={createFormData.target_url}
                  onChange={(e) =>
                    setCreateFormData((prev) => ({ ...prev, target_url: e.target.value }))
                  }
                  className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 font-mono shadow-2xs"
                />
              </div>

              {/* 5. Status */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status
                </label>
                <div className="relative">
                  <select
                    value={createFormData.status}
                    onChange={(e) =>
                      setCreateFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className="w-full text-xs font-medium pl-3 pr-9 py-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 cursor-pointer appearance-none shadow-2xs"
                  >
                    <option value="active">Active (Production)</option>
                    <option value="testing">Testing (QA)</option>
                    <option value="paused">Paused</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isPending ? "Saving..." : "Save Button"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Button Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Edit Button Configuration
                </h3>
                <p className="text-xs text-slate-500">
                  Update button details, functionality, and link.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto pr-2">
              {/* Location */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subaccount / Location *
                </label>
                <div className="relative">
                  <select
                    value={editFormData.location_id}
                    onChange={(e) =>
                      setEditFormData((prev) => ({ ...prev, location_id: e.target.value }))
                    }
                    className="w-full text-xs font-medium pl-3 pr-9 py-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 cursor-pointer appearance-none shadow-2xs"
                    required
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Button Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Button Name *
                </label>
                <input
                  type="text"
                  value={editFormData.name}
                  onChange={(e) =>
                    setEditFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full text-xs font-medium p-2.5 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 shadow-2xs"
                  required
                />
              </div>

              {/* Functionality */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Overall Functionality *
                </label>
                <textarea
                  rows={4}
                  value={editFormData.functionality}
                  onChange={(e) =>
                    setEditFormData((prev) => ({ ...prev, functionality: e.target.value }))
                  }
                  className="w-full text-xs font-medium p-2.5 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 resize-none shadow-2xs"
                  required
                />
              </div>

              {/* Target Page Link */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Page Link (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://app.kairosautomation.com/v2/location/..."
                  value={editFormData.target_url}
                  onChange={(e) =>
                    setEditFormData((prev) => ({ ...prev, target_url: e.target.value }))
                  }
                  className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 font-mono shadow-2xs"
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Operating Status
                </label>
                <div className="relative">
                  <select
                    value={editFormData.status}
                    onChange={(e) =>
                      setEditFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className="w-full text-xs font-medium pl-3 pr-9 py-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 cursor-pointer appearance-none shadow-2xs"
                  >
                    <option value="active">Active (Production)</option>
                    <option value="testing">Testing (QA)</option>
                    <option value="paused">Paused</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {buttonToDelete && (
        <div className="fixed inset-0 z-60 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Delete &ldquo;{buttonToDelete.name}&rdquo;?
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to remove this button from the catalog? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setButtonToDelete(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isPending}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer"
              >
                {isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-4 px-6 text-center text-xs text-slate-500">
        Button Catalog &bull; GoHighLevel Custom Button Coordinator
      </footer>
    </div>
  );
}
