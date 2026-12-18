export function createSchemaOptions(collection) {
  const transform = (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  };

  return {
    collection,
    versionKey: false,
    toJSON: { virtuals: true, versionKey: false, transform },
    toObject: { virtuals: true, versionKey: false, transform },
  };
}
