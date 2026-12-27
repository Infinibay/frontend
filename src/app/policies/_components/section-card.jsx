import { ResponsiveStack } from '@infinibay/harbor';

// Card shell shared by every policies section, aligned to the Studio card system.
export const SectionCard = ({ icon, title, action, children }) => (
  <section className="studio-card p-5">
    <ResponsiveStack direction="col" gap={3.5}>
      <ResponsiveStack direction="row" gap={2} align="center">
        {icon}
        <span className="text-sm font-bold text-fg">{title}</span>
        {action ? <div className="ml-auto">{action}</div> : null}
      </ResponsiveStack>
      {children}
    </ResponsiveStack>
  </section>
);
