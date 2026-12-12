import { useSheetDrag } from './useSheetDrag';

/**
 * The grab bar on pop-up sheets (Filters, start picker, Settings): drag it
 * down, or tap it, to close the sheet. Hidden from assistive tech and the tab
 * order, since each sheet already has its own Done or close button.
 */
export default function DialogHandle({ onClose }: { onClose: () => void }) {
  const { onClick: _keyboardOnly, ...pointer } = useSheetDrag(false, (collapsed) => {
    if (collapsed) onClose();
  });
  void _keyboardOnly;
  return (
    <div className="v2-handle sheet-grab dialog-grab" aria-hidden="true" {...pointer}>
      <span />
    </div>
  );
}
