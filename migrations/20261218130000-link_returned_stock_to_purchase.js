'use strict';

/* Sale returns created the seller's stock row without purchase_id /
   purchase_product_id, so the piece showed "Not in stock" on its purchase.
   Copy the link from the seller's latest earlier row of the same certificate. */
const LINKS = `
  SELECT s.id,
    (SELECT x.id FROM stocks x
      WHERE x.certificate_no = s.certificate_no AND x.user_id = s.user_id
        AND x.purchase_id IS NOT NULL AND x.id < s.id
      ORDER BY x.id DESC LIMIT 1) AS from_id
  FROM stocks s
  WHERE s.return_id IS NOT NULL AND s.purchase_id IS NULL
    AND s.certificate_no IS NOT NULL AND s.certificate_no <> ''`;

module.exports = {
  LINKS,

  async up (queryInterface) {
    const { sequelize } = queryInterface;
    const rows = await sequelize.query(LINKS, { type: sequelize.QueryTypes.SELECT });
    for (const row of rows.filter((r) => r.from_id)) {
      await sequelize.query(
        `UPDATE stocks s JOIN stocks o ON o.id = :from
         SET s.purchase_id = o.purchase_id, s.purchase_product_id = o.purchase_product_id
         WHERE s.id = :id`,
        { replacements: { id: row.id, from: row.from_id } },
      );
    }
  },

  // the rows filled here are not recorded, and the link is the correct state
  async down () {},
};
