ALTER TABLE `entries`
  MODIFY COLUMN `type` ENUM(
    'TICKET',
    'LEARNING',
    'DB_CHANGE',
    'SQL',
    'SNIPPET',
    'TASKS',
    'ISSUES',
    'NEXT',
    'TIME',
    'PROGRESS',
    'REMARKS'
  ) NOT NULL;

UPDATE `entries`
SET `type` = 'TASKS'
WHERE `type` IN ('TICKET', 'LEARNING', 'DB_CHANGE', 'SQL', 'SNIPPET');

ALTER TABLE `entries`
  MODIFY COLUMN `type` ENUM(
    'TASKS',
    'ISSUES',
    'NEXT',
    'TIME',
    'PROGRESS',
    'REMARKS'
  ) NOT NULL;
