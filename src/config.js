// Site-wide settings. Edit these to rebrand the tool.
export const config = {
  title: 'PyGrader',
  organization: 'PARCE-LAB · Virginia Commonwealth University',
  // Link in the header back to the main site (set to '' to hide it).
  homeUrl: 'https://parce-lab.github.io/webpage/',
  homeLabel: 'PARCE-LAB',
  // How the student ID is asked for and checked before downloading. Set pattern to null to accept anything.
  studentIdLabel: 'VCU ID',
  studentIdPattern: /^V\d{8}$/,
  studentIdHint: 'V followed by 8 digits, e.g. V01234567',
  requireStudentId: true,
};
