import { useEffect, useState } from "react";
import { apiRequest } from "../../api";

function getParticipantName(participant) {
  return participant.username?.trim() || "Enjoint member";
}

function ParticipantAvatar({ participant, isDark }) {
  const name = getParticipantName(participant);
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return participant.photo ? (
    <img
      alt=""
      className="size-9 shrink-0 rounded-full object-cover"
      src={participant.photo}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`flex size-9 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
        isDark ? "bg-[#3a2938] text-[#ff9acb]" : "bg-[#ffe5f1] text-[#b83272]"
      }`}
    >
      {initials}
    </span>
  );
}

export default function EventParticipantsList({
  accessToken,
  eventId,
  isDark,
  participantCount,
}) {
  const [participants, setParticipants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isActive = true;

    apiRequest(`/events/${eventId}/participants`, { token: accessToken })
      .then((result) => {
        if (!Array.isArray(result)) {
          throw new Error("The participants API returned an invalid response.");
        }
        if (isActive) setParticipants(result);
      })
      .catch((requestError) => {
        if (isActive) {
          setParticipants([]);
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [accessToken, eventId, retryCount]);

  const retry = () => {
    setIsLoading(true);
    setError("");
    setRetryCount((count) => count + 1);
  };
  const displayedCount = participantCount ?? participants.length;

  return (
    <section className="mt-4">
      <h3 className="text-sm font-bold">Participants ({displayedCount})</h3>
      {isLoading ? (
        <p aria-live="polite" className="mt-2 text-xs text-current/60" role="status">
          Loading participants...
        </p>
      ) : error ? (
        <div className="mt-2 flex items-center gap-3 text-xs" role="alert">
          <span className="text-red-500">{error}</span>
          <button
            className="shrink-0 font-semibold text-[#ff65ac] underline"
            onClick={retry}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : participants.length === 0 ? (
        <p className="mt-2 text-xs text-current/60">No participants yet.</p>
      ) : (
        <ul className="mt-2 grid gap-2">
          {participants.map((participant, index) => (
            <li
              className="flex min-w-0 items-center gap-2"
              key={participant.friendId || `${participant.username || "member"}-${index}`}
            >
              <ParticipantAvatar isDark={isDark} participant={participant} />
              <span className="truncate text-xs font-medium">
                {getParticipantName(participant)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
