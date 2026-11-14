def celsius_to_fahrenheit(c):
    # TODO: convert c (degrees Celsius) to degrees Fahrenheit
    pass


def average(values):
    # TODO: return the mean of values, or 0.0 for an empty list
    pass


def read_temperatures(path):
    # TODO: read the CSV file and return the Celsius column as a list of floats
    pass


if __name__ == "__main__":
    print(celsius_to_fahrenheit(100))
    temps = read_temperatures("temperatures.csv")
    print("Readings:", temps)
    print("Average:", average(temps or []))
