// expo-file-system is native; tests get a File that only remembers its URI
// and name, enough to check what register puts in the form.
class File {
  constructor(...uris) {
    this.uri = uris.map(String).join('/');
    this.name = this.uri.split('/').pop();
  }
}
module.exports = { File };
