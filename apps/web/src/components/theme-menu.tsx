'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { ActionMenu } from '@/components/menu-button';
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';
import {
  applyTheme,
  LIGHT_QUERY,
  readThemeChoice,
  THEME_CHOICES,
  THEME_STORAGE_KEY,
  type ThemeChoice,
} from '@/lib/theme';
import './theme-menu.css';

const CHANGE_EVENT = 'tema-alterado';

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** A escolha salva; no servidor (e na hidratação) vale "Sistema", como o script do `<head>` assume sem nada salvo. */
function useThemeChoice() {
  return useSyncExternalStore(subscribe, readThemeChoice, () => 'sistema' as ThemeChoice);
}

function chooseTheme(choice: ThemeChoice) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // Sem armazenamento (modo privado bloqueado): o tema vale só até recarregar.
  }
  applyTheme(choice);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const ICONS: Record<ThemeChoice, string> = {
  // Ícones do lucide (Sun, Moon, Monitor), em linha como os demais do projeto.
  claro: 'M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  escuro: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z',
  sistema: 'M4 4h16v12H4zM8 20h8M12 16v4',
};

/**
 * Seletor do tema (no cabeçalho do celular, só o ícone; na barra lateral, com o texto): Claro, Escuro ou Sistema (padrão). A escolha vale na hora (atributo `data-theme`
 * no `<html>`), fica salva no navegador e, em "Sistema", acompanha a troca de tema do sistema com a página aberta.
 */
export function ThemeMenu({ showLabel = false }: { showLabel?: boolean }) {
  const choice = useThemeChoice();
  const current = THEME_CHOICES.find((item) => item.value === choice)!;

  useEffect(() => {
    if (choice !== 'sistema' || typeof matchMedia !== 'function') return;
    const query = matchMedia(LIGHT_QUERY);
    const sync = () => applyTheme('sistema');
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [choice]);

  return (
    <ActionMenu
      className={showLabel ? 'theme-menu theme-menu-row' : 'theme-menu'}
      contentClassName="theme-menu-options"
      accessibleLabel={`Tema: ${current.label}`}
      label={(
        <>
          <svg className="theme-menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d={ICONS[choice]} />
          </svg>
          {showLabel && <span>Tema: {current.label}</span>}
        </>
      )}
    >
      <DropdownMenuRadioGroup aria-label="Tema" value={choice} onValueChange={(value) => chooseTheme(value as ThemeChoice)}>
        {THEME_CHOICES.map((item) => (
          <DropdownMenuRadioItem key={item.value} value={item.value} closeOnClick>
            <svg className="theme-menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d={ICONS[item.value]} />
            </svg>
            {item.label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </ActionMenu>
  );
}
