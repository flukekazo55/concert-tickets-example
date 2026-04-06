"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  IconCheckCircle,
  IconHome,
  IconInbox,
  IconLogOut,
  IconRefresh,
  IconX,
  IconXCircle,
} from "@/features/tickets/icons";
import { AdminScreen } from "@/features/tickets/components/admin-screen";
import { SidebarItem } from "@/features/tickets/components/sidebar-item";
import { UserScreen } from "@/features/tickets/components/user-screen";
import {
  AdminOverviewResponse,
  AdminTab,
  Concert,
  DashboardStats,
  HistoryItem,
  Role,
  UserConcert,
} from "@/features/tickets/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";
const DEMO_USER_ID = "user-1";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unexpected error";
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  return date
    .toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    .replace(",", "");
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") ?? "";
  let payload: unknown = null;

  if (contentType.includes("application/json")) {
    payload = await response.json();
  }

  if (!response.ok) {
    let message = response.statusText;

    if (payload && typeof payload === "object" && "message" in payload) {
      const payloadMessage = (payload as { message?: string | string[] }).message;

      if (Array.isArray(payloadMessage)) {
        message = payloadMessage.join(", ");
      } else if (typeof payloadMessage === "string") {
        message = payloadMessage;
      }
    }

    throw new Error(message || "Request failed");
  }

  return payload as T;
}

export default function Home() {
  const [role, setRole] = useState<Role>("admin");
  const [adminTab, setAdminTab] = useState<AdminTab>("overview");

  const [concerts, setConcerts] = useState<Concert[]>([]);
  const [userConcerts, setUserConcerts] = useState<UserConcert[]>([]);
  const [adminHistory, setAdminHistory] = useState<HistoryItem[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalSeats: 0,
    reserved: 0,
    canceled: 0,
  });

  const [createName, setCreateName] = useState("");
  const [createSeats, setCreateSeats] = useState("500");
  const [createDescription, setCreateDescription] = useState("");

  const [confirmDeleteConcertId, setConfirmDeleteConcertId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  const confirmDeleteConcert = useMemo(
    () => concerts.find((concert) => concert.id === confirmDeleteConcertId) ?? null,
    [concerts, confirmDeleteConcertId],
  );

  const isAdminHomeActive = adminTab === "overview" || adminTab === "create";

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [toastMessage]);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setIsLoading(true);
      setPageError(null);

      try {
        if (role === "admin") {
          if (adminTab === "history") {
            const historyPayload = await apiRequest<HistoryItem[]>("/admin/history");
            if (isMounted) {
              setAdminHistory(historyPayload);
            }
          } else {
            const payload = await apiRequest<AdminOverviewResponse>("/admin/overview");
            if (isMounted) {
              setStats(payload.stats);
              setConcerts(payload.concerts);
            }
          }
        } else {
          const concertPayload = await apiRequest<UserConcert[]>(
            `/users/${DEMO_USER_ID}/concerts`,
          );

          if (isMounted) {
            setUserConcerts(concertPayload);
          }
        }
      } catch (error) {
        if (isMounted) {
          setPageError(getErrorMessage(error));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      isMounted = false;
    };
  }, [role, adminTab]);

  const reloadAdminOverview = async () => {
    const payload = await apiRequest<AdminOverviewResponse>("/admin/overview");
    setStats(payload.stats);
    setConcerts(payload.concerts);
  };

  const reloadUserData = async () => {
    const concertPayload = await apiRequest<UserConcert[]>(
      `/users/${DEMO_USER_ID}/concerts`,
    );

    setUserConcerts(concertPayload);
  };

  const switchRole = () => {
    if (role === "admin") {
      setRole("user");
      setConfirmDeleteConcertId(null);
      return;
    }

    setRole("admin");
    setAdminTab("overview");
  };

  const handleCreateConcert = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = createName.trim();
    const description = createDescription.trim();
    const totalSeats = Number(createSeats);

    if (!name || !description || !Number.isFinite(totalSeats) || totalSeats <= 0) {
      setPageError("Please complete all required fields.");
      return;
    }

    setIsSubmitting(true);
    setPageError(null);

    try {
      await apiRequest<Concert>("/admin/concerts", {
        method: "POST",
        body: JSON.stringify({
          name,
          description,
          totalSeats,
        }),
      });

      setCreateName("");
      setCreateSeats("500");
      setCreateDescription("");
      setAdminTab("overview");

      await reloadAdminOverview();
      setToastMessage("Create concert successfully");
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDeleteDialog = (concertId: string) => {
    setConfirmDeleteConcertId(concertId);
  };

  const closeDeleteDialog = () => {
    setConfirmDeleteConcertId(null);
  };

  const confirmDelete = async () => {
    if (!confirmDeleteConcert) {
      return;
    }

    setIsSubmitting(true);
    setPageError(null);

    try {
      await apiRequest<{ success: true }>(`/admin/concerts/${confirmDeleteConcert.id}`, {
        method: "DELETE",
      });

      await reloadAdminOverview();
      setConfirmDeleteConcertId(null);
      setToastMessage("Delete concert successfully");
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const reserveSeat = async (concertId: string) => {
    setIsSubmitting(true);
    setPageError(null);

    try {
      await apiRequest<{ success: true }>(
        `/users/${DEMO_USER_ID}/concerts/${concertId}/reserve`,
        {
          method: "POST",
        },
      );

      await reloadUserData();
      setToastMessage("Reserve successfully");
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelSeat = async (concertId: string) => {
    setIsSubmitting(true);
    setPageError(null);

    try {
      await apiRequest<{ success: true }>(
        `/users/${DEMO_USER_ID}/concerts/${concertId}/reserve`,
        {
          method: "DELETE",
        },
      );

      await reloadUserData();
      setToastMessage("Cancel successfully");
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="screen-root">
      {toastMessage ? (
        <div className="success-alert" role="status" aria-live="polite">
          <IconCheckCircle className="icon alert-icon" />
          <p className="alert-message">{toastMessage}</p>
          <button
            type="button"
            className="alert-close"
            onClick={() => setToastMessage(null)}
            aria-label="Close alert"
          >
            <IconX className="icon" />
          </button>
        </div>
      ) : null}

      <div className="app-layout">
        <aside className="sidebar" aria-label="Main navigation">
          <div className="sidebar-top">
            <div className="brand-wrapper">
              <h1 className="brand-title">{role === "admin" ? "Admin" : "User"}</h1>
            </div>

            <nav className="sidebar-nav">
              {role === "admin" ? (
                <>
                  <SidebarItem
                    isActive={isAdminHomeActive}
                    onClick={() => setAdminTab("overview")}
                    icon={<IconHome className="icon" />}
                    label="Home"
                  />
                  <SidebarItem
                    isActive={adminTab === "history"}
                    onClick={() => setAdminTab("history")}
                    icon={<IconInbox className="icon" />}
                    label="History"
                  />
                </>
              ) : null}

              <SidebarItem
                onClick={switchRole}
                icon={<IconRefresh className="icon" />}
                label={role === "admin" ? "Switch to user" : "Switch to Admin"}
              />
            </nav>
          </div>

          <SidebarItem icon={<IconLogOut className="icon" />} label="Logout" />
        </aside>

        <main className="workspace">
          <div className="workspace-inner">
            {pageError ? <p className="status-note error">{pageError}</p> : null}
            {isLoading ? <p className="status-note">Loading data...</p> : null}

            {role === "admin" ? (
              <AdminScreen
                adminTab={adminTab}
                concerts={concerts}
                adminHistory={adminHistory}
                stats={stats}
                isSubmitting={isSubmitting}
                createName={createName}
                createSeats={createSeats}
                createDescription={createDescription}
                onAdminTabChange={setAdminTab}
                onCreateNameChange={setCreateName}
                onCreateSeatsChange={setCreateSeats}
                onCreateDescriptionChange={setCreateDescription}
                onCreateConcert={(event) => {
                  void handleCreateConcert(event);
                }}
                onDeleteRequest={openDeleteDialog}
                formatDateTime={formatDateTime}
              />
            ) : (
              <UserScreen
                userConcerts={userConcerts}
                isSubmitting={isSubmitting}
                onReserve={(concertId) => {
                  void reserveSeat(concertId);
                }}
                onCancel={(concertId) => {
                  void cancelSeat(concertId);
                }}
              />
            )}
          </div>
        </main>
      </div>

      {confirmDeleteConcert ? (
        <div className="modal-overlay" role="presentation" onClick={closeDeleteDialog}>
          <section
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="confirm-content">
              <div className="confirm-icon-wrap">
                <IconXCircle className="icon" />
              </div>

              <h2 className="confirm-title" id="confirm-title">
                {`Are you sure to delete?`}
                <br />
                {`\"${confirmDeleteConcert.name}\"`}
              </h2>

              <div className="confirm-actions">
                <button
                  type="button"
                  className="modal-button secondary"
                  onClick={closeDeleteDialog}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="modal-button danger"
                  onClick={() => void confirmDelete()}
                  disabled={isSubmitting}
                >
                  Delete
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
