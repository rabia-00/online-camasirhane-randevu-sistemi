"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

type FaultReason =
  | "Su almıyor"
  | "Kilitlenmiyor"
  | "Kazan dönmüyor"
  | "Hata kodu / Diğer";

type SwapCandidate = {
  id: string;
  startTime: string;
  machine: { name: string; code: string };
};

type IncomingSwap = {
  id: string;
  expiresAt: string;
  reservation: {
    startTime: string;
    machine: { name: string; code: string };
  };
};

const reasons: FaultReason[] = [
  "Su almıyor",
  "Kilitlenmiyor",
  "Kazan dönmüyor",
  "Hata kodu / Diğer",
];

function displayTime(value: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function FaultReportAction({
  reservationId,
}: {
  reservationId: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<FaultReason>(reasons[0]);
  const [note, setNote] = useState("");
  const [candidate, setCandidate] = useState<{
    id: string;
    name: string;
    code: string;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [reported, setReported] = useState(false);

  async function reportFault(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(`/api/reservations/${reservationId}/fault`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, note }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Arıza bildirilemedi.");
      setOpen(false);
      setReported(true);
      if (result.candidate) {
        setCandidate(result.candidate);
        setMessage("Yedek makine bulundu. İsterseniz randevunuzu taşıyın.");
      } else {
        setMessage(
          "Yedek makine bulunamadı. Randevu iptal edildi ve aylık hakkınız iade edildi. Yeni saat seçebilirsiniz.",
        );
      }
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Arıza bildirilemedi.",
      );
    } finally {
      setPending(false);
    }
  }

  async function moveReservation() {
    if (!candidate) return;
    setPending(true);
    try {
      const response = await fetch(
        `/api/reservations/${reservationId}/fault/move`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ machineId: candidate.id }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Randevu taşınamadı.");
      setCandidate(null);
      setMessage(
        "Randevunuz yedek makineye taşındı. Yeni doğrulama kodunuz kartınızda.",
      );
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Randevu taşınamadı.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-4 space-y-3">
      {!open && !candidate && !reported && (
        <Button onClick={() => setOpen(true)} type="button" variant="outline">
          Makine Arızalı Bildir
        </Button>
      )}
      {open && !candidate && (
        <form
          className="space-y-3 rounded-lg border p-4"
          onSubmit={reportFault}
        >
          <label className="block text-sm font-medium">
            Arıza nedeni
            <select
              className="mt-1 min-h-11 w-full rounded-md border bg-background px-3"
              onChange={(event) => setReason(event.target.value as FaultReason)}
              value={reason}
            >
              {reasons.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Kısa not (isteğe bağlı)
            <input
              className="mt-1 min-h-11 w-full rounded-md border bg-background px-3"
              maxLength={200}
              onChange={(event) => setNote(event.target.value)}
              value={note}
            />
          </label>
          <div className="flex gap-2">
            <Button disabled={pending} type="submit">
              {pending ? "Bildiriliyor…" : "Arızayı bildir"}
            </Button>
            <Button
              onClick={() => setOpen(false)}
              type="button"
              variant="outline"
            >
              Vazgeç
            </Button>
          </div>
        </form>
      )}
      {candidate && (
        <Button disabled={pending} onClick={moveReservation} type="button">
          Makine {candidate.code} Boş — Buraya Taşı
        </Button>
      )}
      {message && (
        <p className="text-sm text-muted-foreground" role="status">
          {message}{" "}
          {!candidate && message.includes("Yeni saat") && (
            <a
              className="font-semibold text-primary underline"
              href="/reservations"
            >
              Boş saat seç
            </a>
          )}
        </p>
      )}
    </div>
  );
}

export function SwapAction({ reservationId }: { reservationId: string }) {
  const [open, setOpen] = useState(false);
  const [candidates, setCandidates] = useState<SwapCandidate[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function loadCandidates() {
    setOpen(true);
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/swaps/candidates?reservationId=${encodeURIComponent(reservationId)}`,
        { cache: "no-store" },
      );
      const result = await response.json();
      if (!response.ok) throw new Error("Bu randevu için takas yapılamıyor.");
      setCandidates(result.candidates);
      if (result.candidates.length === 0)
        setMessage("Aynı gün içinde uygun takas randevusu bulunamadı.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Takas adayları alınamadı.",
      );
    } finally {
      setPending(false);
    }
  }

  async function sendRequest() {
    setPending(true);
    try {
      const response = await fetch("/api/swaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId,
          targetReservationId: selectedId,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error ?? "Takas isteği gönderilemedi; kuralları kontrol edin.",
        );
      setMessage("Takas isteği 15 dakika içinde yanıtlanmalı.");
      setCandidates([]);
      setOpen(false);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Takas isteği gönderilemedi.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-4 space-y-3">
      {!open && (
        <Button onClick={loadCandidates} type="button" variant="outline">
          Takas İste
        </Button>
      )}
      {open && candidates.length > 0 && (
        <div className="space-y-3 rounded-lg border p-4">
          <label className="block text-sm font-medium">
            Aynı gün uygun randevular
            <select
              className="mt-1 min-h-11 w-full rounded-md border bg-background px-3"
              onChange={(event) => setSelectedId(event.target.value)}
              value={selectedId}
            >
              <option value="">Randevu seçin</option>
              {candidates.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {displayTime(candidate.startTime)} · {candidate.machine.name}{" "}
                  ({candidate.machine.code})
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <Button
              disabled={pending || !selectedId}
              onClick={sendRequest}
              type="button"
            >
              İstek gönder
            </Button>
            <Button
              onClick={() => setOpen(false)}
              type="button"
              variant="outline"
            >
              Kapat
            </Button>
          </div>
        </div>
      )}
      {open && candidates.length === 0 && !pending && (
        <Button onClick={() => setOpen(false)} type="button" variant="outline">
          Kapat
        </Button>
      )}
      {pending && <p className="text-sm text-muted-foreground">İşleniyor…</p>}
      {message && (
        <p className="text-sm text-muted-foreground" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

export function SwapInbox() {
  const router = useRouter();
  const [swaps, setSwaps] = useState<IncomingSwap[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/swaps", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Takas istekleri yüklenemedi.");
        return response.json();
      })
      .then((result) => {
        if (active) setSwaps(result.swaps);
      })
      .catch(() => {
        if (active) setMessage("Bekleyen takas istekleri alınamadı.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function respond(id: string, decision: "ACCEPTED" | "REJECTED") {
    try {
      const response = await fetch(`/api/swaps/${id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error ?? "Takas isteği artık geçerli değil.");
      } else {
        setMessage(
          decision === "ACCEPTED"
            ? "Takas tamamlandı."
            : "Takas isteği reddedildi.",
        );
      }
      setSwaps((current) => current.filter((swap) => swap.id !== id));
      router.refresh();
    } catch {
      setMessage("İstek gönderilemedi. İnternet bağlantınızı kontrol edin.");
    }
  }

  if (!swaps.length && !message) return null;
  return (
    <section
      className="mb-6 space-y-3 rounded-xl border p-4"
      aria-label="Gelen takas istekleri"
    >
      <h2 className="font-semibold">Gelen takas istekleri</h2>
      {swaps.map((swap) => (
        <div
          className="flex flex-wrap items-center justify-between gap-3"
          key={swap.id}
        >
          <p className="text-sm">
            {displayTime(swap.reservation.startTime)} ·{" "}
            {swap.reservation.machine.name} ({swap.reservation.machine.code})
          </p>
          <div className="flex gap-2">
            <Button onClick={() => respond(swap.id, "ACCEPTED")} type="button">
              Kabul Et
            </Button>
            <Button
              onClick={() => respond(swap.id, "REJECTED")}
              type="button"
              variant="outline"
            >
              Reddet
            </Button>
          </div>
        </div>
      ))}
      {message && (
        <p className="text-sm text-muted-foreground" role="status">
          {message}
        </p>
      )}
    </section>
  );
}
