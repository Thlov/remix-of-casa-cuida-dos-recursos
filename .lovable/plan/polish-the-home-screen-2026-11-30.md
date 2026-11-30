# Polish the home screen

Visual and clarity pass on the first screen only. Same data, same simulator, same dark palette, fonts and Portuguese copy rules.

## What changes

1. **Status card at the top**
   - One clear headline that matches the house state: "Casa protegida", "Atenção" or "Emergência", with a matching color.
   - Shows how many modules are being watched and when the last reading arrived.
   - The critical alert keeps its pulse; the warning state looks calmer.

2. **Alert card**
   - Severity label uses the module's own color (gas red, power amber, water blue) instead of always amber.
   - Primary action "Ver detalhes" and secondary "Já verifiquei" have equal height and fill the row on small screens.
   - When several alerts are active, a small "+N outros alertas" link goes to Histórico.

3. **Module cards**
   - Each card gets a thin left accent in the module color, and a clear status chip ("Normal", "Alerta", "Não instalado").
   - Mini graphics react to live values (water bars scale with flow, power bar fills by percent of the usual level) instead of fixed shapes.
   - Not-installed modules look dimmer, with one clear "Adicionar módulo" call to action.

4. **Header and spacing**
   - Tighter top area: logo, house picker and live badge on two tidy rows; clock moves next to the live badge.
   - Remove the duplicate "Testar cenários" strip at the bottom (the flask button in the header stays).
   - Consistent spacing between sections.

5. **Module detail sheet**
   - Adds today's total and the usual level under the big number, so the chart has context.

## Technical details
- Files: `src/routes/index.tsx`, small additions in `src/components/nexo/ui.tsx` (status chip) and `src/styles.css` if a new token is needed.
- No store or logic changes; values come from existing `useNexo` fields (`deltaPercent`, `flowRateLpm`, `realLastMsgMs`, `alerts`).
- Check in the browser at mobile width for normal, warning and critical states via the scenario sheet.
