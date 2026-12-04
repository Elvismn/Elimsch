/**
 * Universal pagination helper.
 * Query params: ?page=1&limit=20
 * Returns: { items: [...], pagination: { page, limit, total, totalPages, hasNext, hasPrev } }
 **/
async function paginate(Model, filter, req, { populate, sort = '-createdAt' } = {}) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  let query = Model.find(filter).sort(sort).skip(skip).limit(limit);

  if (populate) {
    const paths = Array.isArray(populate) ? populate : [populate];
    paths.forEach((p) => {
      query = query.populate(p);
    });
  }

  const [items, total] = await Promise.all([query, Model.countDocuments(filter)]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
}

module.exports = { paginate };