export function getAdminSectionFromPath(pathname, basePath, defaultSection = 'overview') {
  if (!pathname || pathname === basePath || pathname === `${basePath}/`) {
    return defaultSection;
  }

  const sectionPath = pathname.replace(`${basePath}/`, '');
  return sectionPath.split('/')[0] || defaultSection;
}
