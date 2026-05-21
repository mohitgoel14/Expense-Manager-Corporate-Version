const { ObjectId } = require("mongodb");

function serializeValue(value) {
  if (value instanceof ObjectId) {
    return value.toString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(serializeValue);
  }

  if (value && typeof value === "object") {
    return Object.entries(value).reduce((accumulator, [key, nestedValue]) => {
      accumulator[key] = serializeValue(nestedValue);
      return accumulator;
    }, {});
  }

  return value;
}

function serializeDocument(document) {
  if (!document) {
    return null;
  }

  const serialized = serializeValue(document);
  if (serialized._id) {
    serialized.id = serialized._id;
    delete serialized._id;
  }

  return serialized;
}

function serializeDocuments(documents = []) {
  return documents.map(serializeDocument);
}

module.exports = {
  serializeDocument,
  serializeDocuments,
};
