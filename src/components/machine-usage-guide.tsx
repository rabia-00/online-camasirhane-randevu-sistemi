"use client";

import { useEffect, useState } from "react";

const preferenceKey = "kyk-machine-guide-hidden";

export function MachineUsageGuide({
  alwaysVisible = false,
}: {
  alwaysVisible?: boolean;
}) {
  const [visible, setVisible] = useState(alwaysVisible);
  const [dontShowAutomatically, setDontShowAutomatically] = useState(false);

  useEffect(() => {
    const hidden = window.localStorage.getItem(preferenceKey) === "true";
    setDontShowAutomatically(hidden);
    setVisible(alwaysVisible || !hidden);
  }, [alwaysVisible]);

  return (
    <section
      aria-labelledby="machine-usage-guide-title"
      className="rounded-xl border bg-card p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold" id="machine-usage-guide-title">
          Makine Kullanım Rehberi
        </h2>
        {!visible && (
          <button
            className="text-sm font-semibold text-primary underline"
            onClick={() => setVisible(true)}
            type="button"
          >
            Rehberi göster
          </button>
        )}
      </div>
      {visible && (
        <>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            <li>
              Çamaşırları kapak rahatça kapanacak kadar yerleştirin. Yorgan ve
              mont gibi hacimli parçaları makineye sıkıştırmayın.
            </li>
            <li>
              Deterjanı ve yumuşatıcıyı kendi gözlerine, ölçüsünde koyun. Fazla
              deterjan köpük ve taşmaya neden olabilir.
            </li>
            <li>
              Kumaş etiketine uygun program ve sıcaklığı seçin; emin değilseniz
              hassas ve düşük sıcaklıklı programı tercih edin.
            </li>
            <li>
              Yıkama 60 dakika, boşaltma tamponu 10 dakikadır. Program biter
              bitmez çamaşırlarınızı zamanında alın.
            </li>
            <li>
              Çıkarken kazanı kontrol edin ve kapağı hafif aralık bırakın.
            </li>
          </ul>
          {!alwaysVisible && (
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input
                checked={dontShowAutomatically}
                onChange={(event) => {
                  setDontShowAutomatically(event.target.checked);
                  window.localStorage.setItem(
                    preferenceKey,
                    String(event.target.checked),
                  );
                  if (event.target.checked) setVisible(false);
                }}
                type="checkbox"
              />
              Bir daha otomatik gösterme
            </label>
          )}
        </>
      )}
    </section>
  );
}
