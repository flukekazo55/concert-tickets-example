import { IconUser } from "@/features/tickets/icons";
import { UserConcert } from "@/features/tickets/types";

interface UserScreenProps {
  userConcerts: UserConcert[];
  isSubmitting: boolean;
  onReserve: (concertId: string) => void;
  onCancel: (concertId: string) => void;
}

export function UserScreen({
  userConcerts,
  isSubmitting,
  onReserve,
  onCancel,
}: UserScreenProps) {
  return (
    <section className="user-stack">
      <section className="user-list">
        {userConcerts.length > 0 ? (
          userConcerts.map((concert) => {
            const isReserved = concert.hasReservation;

            return (
              <article className="concert-card user-card" key={concert.id}>
                <div className="concert-body">
                  <h2 className="user-title">{concert.name}</h2>
                  <div className="concert-divider" />
                  <p className="concert-description">{concert.description}</p>
                </div>

                <div className="concert-footer">
                  <div className="seat-chip">
                    <IconUser className="icon" />
                    <span>{concert.totalSeats.toLocaleString()}</span>
                  </div>

                  {isReserved ? (
                    <button
                      type="button"
                      className="action-button user-action-button danger"
                      onClick={() => onCancel(concert.id)}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="action-button user-action-button primary"
                      onClick={() => onReserve(concert.id)}
                      disabled={isSubmitting || concert.isSoldOut}
                    >
                      {concert.isSoldOut ? "Sold Out" : "Reserve"}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        ) : (
          <p className="empty-state">No concerts available.</p>
        )}
      </section>
    </section>
  );
}
