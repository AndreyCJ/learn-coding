const getName = function () {
  console.log(this.username);
};

const arrowGetName = (u) => {
  console.log(this.username);
};

const obj = {
  username: "Nera",
  getName,
  arrowGetName,
};

const obj2 = { username: "Back" };

obj.getName();
obj.arrowGetName();
obj.getName.call(obj2);
obj.arrowGetName.call(obj2);
getName.call(obj2);
arrowGetName.call(obj2);

const task1 = () => {
  const userService = {
    currentFilter: "active",
    users: [
      { name: "Alex", status: "active" },
      { name: "Nick", status: "deleted" },
    ],
    getFilteredUsers: function () {
      return this.users.filter(function (user) {
        return user.status === self.currentFilter;
      });
    },
  };
  console.log(userService.getFilteredUsers());
};
