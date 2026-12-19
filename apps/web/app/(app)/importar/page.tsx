'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

/** Importar virou uma aba dentro de Lançamentos — esta rota só redireciona quem tinha o link salvo. */
export default function ImportarRedirectPage() {
  const router = useRouter();

  React.useEffect(() => {
    router.replace('/lancamentos?tab=importar');
  }, [router]);

  return null;
}
