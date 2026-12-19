import { useSelector } from 'react-redux';
import { LoadingOverlay } from '@infinibay/harbor';
import DepartmentSecurityTab from './DepartmentSecurityTab';

const SecuritySection = ({ departmentId }) => {
  const department = useSelector((state) =>
    state.departments.items.find((d) => d.id === departmentId),
  );
  const desktopCount = useSelector((state) => {
    const items = state.vms?.items || [];
    const matching = items.filter(
      (vm) => vm.departmentId === departmentId || vm.department?.id === departmentId,
    ).length;
    return matching || department?.totalMachines || 0;
  });

  if (!department) {
    return <LoadingOverlay label="Loading department…" />;
  }

  return <DepartmentSecurityTab department={department} desktopCount={desktopCount} />;
};

export default SecuritySection;
