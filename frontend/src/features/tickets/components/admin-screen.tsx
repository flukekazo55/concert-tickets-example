import { FormEvent } from "react";
import {
  IconAward,
  IconSave,
  IconTrash,
  IconUser,
  IconXCircle,
} from "@/features/tickets/icons";
import {
  AdminTab,
  Concert,
  DashboardStats,
  HistoryItem,
} from "@/features/tickets/types";
import { StatCard } from "./stat-card";

interface AdminScreenProps {
  adminTab: AdminTab;
  concerts: Concert[];
  adminHistory: HistoryItem[];
  stats: DashboardStats;
  isSubmitting: boolean;
  createName: string;
  createSeats: string;
  createDescription: string;
  onAdminTabChange: (tab: AdminTab) => void;
  onCreateNameChange: (value: string) => void;
  onCreateSeatsChange: (value: string) => void;
  onCreateDescriptionChange: (value: string) => void;
  onCreateConcert: (event: FormEvent<HTMLFormElement>) => void;
  onDeleteRequest: (concertId: string) => void;
  formatDateTime: (iso: string) => string;
}

export function AdminScreen({
  adminTab,
  concerts,
  adminHistory,
  stats,
  isSubmitting,
  createName,
  createSeats,
  createDescription,
  onAdminTabChange,
  onCreateNameChange,
  onCreateSeatsChange,
  onCreateDescriptionChange,
  onCreateConcert,
  onDeleteRequest,
  formatDateTime,
}: AdminScreenProps) {
  if (adminTab === "history") {
    return (
      <section className="history-section">
        <div className="history-table-wrap">
          <table className="history-table">
            <thead>
              <tr>
                <th>Concert Name</th>
                <th>Total Seat</th>
                <th>Status</th>
                <th>User</th>
                <th>Date / Time</th>
              </tr>
            </thead>
            <tbody>
              {adminHistory.length > 0 ? (
                adminHistory.slice(0, 100).map((item) => (
                  <tr key={item.id}>
                    <td>{item.concertName}</td>
                    <td>{item.totalSeats.toLocaleString()}</td>
                    <td>{item.status}</td>
                    <td>{item.userId ?? "-"}</td>
                    <td>{formatDateTime(item.datetime)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="empty-state-cell">
                    No history records yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section className="dashboard-stack">
      <div className="stat-grid">
        <StatCard
          tone="blue"
          icon={<IconUser className="icon stat-icon" />}
          label="Total of seats"
          value={stats.totalSeats.toLocaleString()}
        />
        <StatCard
          tone="green"
          icon={<IconAward className="icon stat-icon" />}
          label="Reserve"
          value={stats.reserved.toLocaleString()}
        />
        <StatCard
          tone="red"
          icon={<IconXCircle className="icon stat-icon" />}
          label="Cancel"
          value={stats.canceled.toLocaleString()}
        />
      </div>

      <section className="panel-stack">
        <div className="tab-strip" role="tablist" aria-label="Admin sections">
          <button
            type="button"
            className={`tab-button ${adminTab === "overview" ? "is-active" : ""}`}
            onClick={() => onAdminTabChange("overview")}
            role="tab"
            aria-selected={adminTab === "overview"}
          >
            Overview
          </button>
          <button
            type="button"
            className={`tab-button ${adminTab === "create" ? "is-active" : ""}`}
            onClick={() => onAdminTabChange("create")}
            role="tab"
            aria-selected={adminTab === "create"}
          >
            Create
          </button>
        </div>

        {adminTab === "overview" ? (
          <div className="overview-list">
            {concerts.length > 0 ? (
              concerts.map((concert) => (
                <article className="concert-card" key={concert.id}>
                  <div className="concert-body">
                    <h2 className="concert-title">{concert.name}</h2>
                    <div className="concert-divider" />
                    <p className="concert-description">{concert.description}</p>
                  </div>

                  <div className="concert-footer">
                    <div className="seat-chip">
                      <IconUser className="icon" />
                      <span>{concert.totalSeats.toLocaleString()}</span>
                    </div>

                    <button
                      type="button"
                      className="action-button danger"
                      onClick={() => onDeleteRequest(concert.id)}
                      disabled={isSubmitting}
                    >
                      <IconTrash className="icon" />
                      Delete
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="empty-state">No concerts found.</p>
            )}
          </div>
        ) : (
          <div className="create-panel">
            <form className="create-form" onSubmit={onCreateConcert}>
              <h2 className="create-title">Create</h2>
              <div className="concert-divider" />

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="concert-name">Concert Name</label>
                  <input
                    id="concert-name"
                    name="concertName"
                    type="text"
                    placeholder="Please input concert name"
                    value={createName}
                    onChange={(event) => onCreateNameChange(event.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="concert-seat">Total of seat</label>
                  <input
                    id="concert-seat"
                    name="concertSeat"
                    type="number"
                    min={1}
                    placeholder="500"
                    value={createSeats}
                    onChange={(event) => onCreateSeatsChange(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="concert-description">Description</label>
                <textarea
                  id="concert-description"
                  name="concertDescription"
                  placeholder="Please input description"
                  value={createDescription}
                  onChange={(event) => onCreateDescriptionChange(event.target.value)}
                  required
                />
              </div>

              <div className="create-actions">
                <button
                  type="submit"
                  className="action-button primary"
                  disabled={isSubmitting}
                >
                  <IconSave className="icon" />
                  Save
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </section>
  );
}
